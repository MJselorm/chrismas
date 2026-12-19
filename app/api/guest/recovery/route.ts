import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { listRecoverySummaries } from "@/lib/queries";
import {
  attachSessionCookie,
  generateOpaqueToken,
  getOptionalGuest,
  getOrCreateGuest,
  hashSecret,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const res = NextResponse.json({
    recoveryLinks: await listRecoverySummaries(guest.id),
  });
  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const label = sanitizeText(body.label, 80) || "Saved private access link";

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashSecret(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 90); // 90 days
  const id = crypto.randomUUID();

  const db = getDb();
  await db.prepare(`
    INSERT INTO guest_recovery_tokens (
      id, guest_id, token_hash, purpose, label, expires_at, created_at
    ) VALUES (?, ?, ?, 'access_link', ?, ?, ?)
  `).run(id, guest.id, tokenHash, label, expiresAt.toISOString(), now.toISOString());

  const recoveryPath = `/recover/${rawToken}`;

  const res = NextResponse.json(
    {
      recoveryPath,
      link: {
        id,
        purpose: "access_link",
        label,
        expiresAt: expiresAt.toISOString(),
        createdAt: now.toISOString(),
        usedAt: null,
      },
      recoveryLinks: await listRecoverySummaries(guest.id),
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const guest = await getOptionalGuest(req);
  if (!guest) {
    return NextResponse.json({ error: "No active session." }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing recovery link id." }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const result = await db
    .prepare(`
      UPDATE guest_recovery_tokens
      SET revoked_at = ?
      WHERE id = ? AND guest_id = ? AND revoked_at IS NULL
    `)
    .run(now, id, guest.id);

  if (result.changes === 0) {
    return NextResponse.json({ error: "Recovery link not found." }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    recoveryLinks: await listRecoverySummaries(guest.id),
  });
}
