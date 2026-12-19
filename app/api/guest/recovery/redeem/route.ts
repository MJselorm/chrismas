import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  attachSessionCookie,
  createSessionForGuest,
  hashSecret,
  sanitizeText,
  toPublicGuestDTO,
  verifySameOrigin,
  type GuestRow,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const rawToken = sanitizeText(body.token, 128);
  if (!rawToken || rawToken.length < 20) {
    return NextResponse.json(
      { error: "This recovery link is invalid or has expired." },
      { status: 400 },
    );
  }

  const db = getDb();
  const tokenHash = hashSecret(rawToken);
  const now = new Date().toISOString();

  const tokenRow = db
    .prepare(`
      SELECT r.id as recovery_id, r.guest_id, r.purpose, r.expires_at, r.used_at, r.revoked_at,
             g.id, g.display_name, g.email, g.phone, g.visit_count, g.created_at, g.last_seen_at
      FROM guest_recovery_tokens r
      JOIN guest_profiles g ON g.id = r.guest_id
      WHERE r.token_hash = ?
    `)
    .get(tokenHash) as
    | (GuestRow & {
        recovery_id: string;
        guest_id: string;
        purpose: "access_link" | "email_recovery";
        expires_at: string;
        used_at: string | null;
        revoked_at: string | null;
      })
    | undefined;

  if (!tokenRow || tokenRow.revoked_at || tokenRow.expires_at <= now) {
    return NextResponse.json(
      { error: "This recovery link is invalid, revoked, or has expired." },
      { status: 404 },
    );
  }

  if (tokenRow.purpose === "email_recovery" && tokenRow.used_at) {
    return NextResponse.json(
      { error: "This one-time recovery link has already been used." },
      { status: 410 },
    );
  }

  db.prepare(`
    UPDATE guest_recovery_tokens
    SET used_at = ?
    WHERE id = ?
  `).run(now, tokenRow.recovery_id);

  db.prepare(`
    UPDATE guest_profiles
    SET visit_count = visit_count + 1, last_seen_at = ?
    WHERE id = ?
  `).run(now, tokenRow.guest_id);

  const session = createSessionForGuest(tokenRow.guest_id, req);

  const res = NextResponse.json({
    ok: true,
    guest: toPublicGuestDTO({
      id: tokenRow.id,
      display_name: tokenRow.display_name,
      email: tokenRow.email,
      phone: tokenRow.phone,
      visit_count: tokenRow.visit_count + 1,
      created_at: tokenRow.created_at,
      last_seen_at: now,
    }),
  });

  attachSessionCookie(req, res, session.rawToken);
  return res;
}
