import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  attachSessionCookie,
  getOrCreateGuest,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { id } = await context.params;
  const wishId = Number(id);
  if (!Number.isInteger(wishId) || wishId <= 0) {
    return NextResponse.json({ error: "Invalid wish id." }, { status: 400 });
  }

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();

  const existingWish = await db
    .prepare("SELECT id FROM wishes WHERE id = ?")
    .get<{ id: number }>(wishId);
  if (!existingWish) {
    return NextResponse.json({ error: "Wish not found." }, { status: 404 });
  }

  const existing = await db
    .prepare("SELECT 1 FROM saved_wishes WHERE guest_id = ? AND wish_id = ?")
    .get(guest.id, wishId);

  let saved = false;
  if (existing) {
    await db.prepare("DELETE FROM saved_wishes WHERE guest_id = ? AND wish_id = ?").run(
      guest.id,
      wishId,
    );
    saved = false;
  } else {
    await db.prepare(
      "INSERT INTO saved_wishes (guest_id, wish_id, created_at) VALUES (?, ?, ?)",
    ).run(guest.id, wishId, new Date().toISOString());
    saved = true;
  }

  const res = NextResponse.json({ saved });
  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
