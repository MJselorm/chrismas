import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  attachSessionCookie,
  getOrCreateGuest,
  isValidEmail,
  sanitizeText,
  toPublicGuestDTO,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const res = NextResponse.json({
    guest: toPublicGuestDTO(guest),
    isNewVisitor: isNewSession,
  });

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const displayName = sanitizeText(body.displayName, 60);
  const rawEmail = sanitizeText(body.email, 200).toLowerCase();
  const rawPhone = sanitizeText(body.phone, 40);

  if (rawEmail && !isValidEmail(rawEmail)) {
    return NextResponse.json(
      { error: "Please enter a valid email address or leave it blank." },
      { status: 400 },
    );
  }

  if (rawPhone && !/^[0-9+\-()\s]{5,40}$/.test(rawPhone)) {
    return NextResponse.json(
      { error: "Please enter a valid phone number or leave it blank." },
      { status: 400 },
    );
  }

  const db = getDb();
  const now = new Date().toISOString();
  await db.prepare(`
    UPDATE guest_profiles
    SET display_name = ?, email = ?, phone = ?, last_seen_at = ?
    WHERE id = ?
  `).run(displayName, rawEmail || null, rawPhone || null, now, guest.id);

  const updated = {
    ...guest,
    display_name: displayName,
    email: rawEmail || null,
    phone: rawPhone || null,
    last_seen_at: now,
  };

  const res = NextResponse.json({ guest: toPublicGuestDTO(updated) });
  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
