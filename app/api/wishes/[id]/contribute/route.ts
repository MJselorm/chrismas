import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, withTransaction } from "@/lib/db";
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

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const result = await withTransaction(async (transaction) => {
    const wishRow = await transaction
      .prepare("SELECT * FROM wishes WHERE id = ? FOR UPDATE")
      .get<WishRow>(wishId);

    if (!wishRow) {
      return { kind: "not_found" as const };
    }

    if (wishRow.progress >= 100) {
      return { kind: "fulfilled" as const };
    }

    const remaining = Math.max(
      wishRow.amount - Math.ceil((wishRow.amount * wishRow.progress) / 100),
      0,
    );
    const requested =
      body.amount === "remaining" ? remaining : Math.round(Number(body.amount));
    if (!Number.isFinite(requested) || requested <= 0) {
      return { kind: "invalid_amount" as const };
    }

    const actualAmount = Math.min(requested, Math.max(remaining, 1));
    const nextProgress =
      body.amount === "remaining" || actualAmount >= remaining
        ? 100
        : Math.min(
            100,
            wishRow.progress + Math.ceil((actualAmount / wishRow.amount) * 100),
          );
    const nextStatus = nextProgress >= 100 ? "Fulfilled" : "Partially fulfilled";
    const now = new Date().toISOString();

    await transaction.prepare(`
      INSERT INTO wish_contributions (id, wish_id, contributor_guest_id, amount, note, created_at)
      VALUES (?, ?, ?, ?, '', ?)
    `).run(crypto.randomUUID(), wishId, guest.id, actualAmount, now);

    await transaction.prepare(`
      UPDATE wishes SET progress = ?, status = ? WHERE id = ?
    `).run(nextProgress, nextStatus, wishId);

    return {
      kind: "success" as const,
      actualAmount,
    };
  });

  if (result.kind === "not_found") {
    return NextResponse.json({ error: "Wish not found." }, { status: 404 });
  }
  if (result.kind === "fulfilled") {
    return NextResponse.json(
      { error: "This wish has already been fulfilled." },
      { status: 400 },
    );
  }
  if (result.kind === "invalid_amount") {
    return NextResponse.json({ error: "Invalid contribution amount." }, { status: 400 });
  }

  const updated = await getDb()
    .prepare("SELECT * FROM wishes WHERE id = ?")
    .get<WishRow>(wishId);
  if (!updated) {
    throw new Error("Could not read the updated wish after contribution.");
  }
  const savedSet = await getSavedWishIdSet(guest.id);

  const res = NextResponse.json({
    wish: mapWishRow(updated, guest.id, savedSet),
    contributedAmount: result.actualAmount,
  });

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
