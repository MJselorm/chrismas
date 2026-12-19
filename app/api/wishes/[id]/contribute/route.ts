import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSavedWishIdSet, mapWishRow, type WishRow } from "@/lib/queries";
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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { guest, isNewSession, newSessionToken } = getOrCreateGuest(req);
  const db = getDb();

  const wishRow = db
    .prepare("SELECT * FROM wishes WHERE id = ?")
    .get(wishId) as WishRow | undefined;

  if (!wishRow) {
    return NextResponse.json({ error: "Wish not found." }, { status: 404 });
  }

  if (wishRow.progress >= 100) {
    return NextResponse.json(
      { error: "This wish has already been fulfilled." },
      { status: 400 },
    );
  }

  const remaining = Math.max(
    wishRow.amount - Math.ceil((wishRow.amount * wishRow.progress) / 100),
    0,
  );

  const requested = body.amount === "remaining" ? remaining : Math.round(Number(body.amount));
  if (!Number.isFinite(requested) || requested <= 0) {
    return NextResponse.json({ error: "Invalid contribution amount." }, { status: 400 });
  }

  const actualAmount = Math.min(requested, Math.max(remaining, 1));
  const nextProgress =
    body.amount === "remaining" || actualAmount >= remaining
      ? 100
      : Math.min(100, wishRow.progress + Math.ceil((actualAmount / wishRow.amount) * 100));
  const nextStatus = nextProgress >= 100 ? "Fulfilled" : "Partially fulfilled";
  const now = new Date().toISOString();

  db.exec("BEGIN TRANSACTION;");
  try {
    db.prepare(`
      INSERT INTO wish_contributions (id, wish_id, contributor_guest_id, amount, note, created_at)
      VALUES (?, ?, ?, ?, '', ?)
    `).run(crypto.randomUUID(), wishId, guest.id, actualAmount, now);

    db.prepare(`
      UPDATE wishes SET progress = ?, status = ? WHERE id = ?
    `).run(nextProgress, nextStatus, wishId);

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  const updated = db.prepare("SELECT * FROM wishes WHERE id = ?").get(wishId) as WishRow;
  const savedSet = getSavedWishIdSet(guest.id);

  const res = NextResponse.json({
    wish: mapWishRow(updated, guest.id, savedSet),
    contributedAmount: actualAmount,
  });

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
