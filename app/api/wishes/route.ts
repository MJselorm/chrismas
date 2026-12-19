import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSavedWishIdSet, mapWishRow, type WishRow } from "@/lib/queries";
import {
  attachSessionCookie,
  getOrCreateGuest,
  isValidImageUrl,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";
import { WISH_CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEFAULT_WISH_IMAGE_BY_CATEGORY: Record<string, string> = {
  Food: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85",
  Clothing:
    "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=1000&q=85",
  "School supplies":
    "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=85",
  Gifts:
    "https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=1000&q=85",
  Experiences:
    "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1000&q=85",
  Other:
    "https://images.unsplash.com/photo-1513883049090-d0b7439799bf?auto=format&fit=crop&w=1000&q=85",
};

export async function GET(req: NextRequest) {
  const { guest, isNewSession, newSessionToken } = getOrCreateGuest(req);
  const db = getDb();
  const savedSet = getSavedWishIdSet(guest.id);

  const rows = db
    .prepare(`
      SELECT * FROM wishes
      WHERE status != 'Pending review' OR owner_guest_id = ?
      ORDER BY id ASC
    `)
    .all(guest.id) as WishRow[];

  const wishes = rows.map((row) => mapWishRow(row, guest.id, savedSet));

  const res = NextResponse.json({ wishes });
  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const title = sanitizeText(body.title, 90);
  const description = sanitizeText(body.description, 600);
  const firstName = sanitizeText(body.firstName, 40);
  const location = sanitizeText(body.location, 60) || "Local community";
  const category = sanitizeText(body.category, 40);
  const amount = Math.round(Number(body.budget));
  const isAnonymous = body.privacy === "anonymous";
  const uploadedImage = sanitizeText(body.imageUrl, 300);

  if (
    !title ||
    !description ||
    !firstName ||
    !Number.isFinite(amount) ||
    amount < 1 ||
    amount > 2000 ||
    !WISH_CATEGORIES.includes(category as (typeof WISH_CATEGORIES)[number])
  ) {
    return NextResponse.json(
      { error: "Please check all required wish fields and estimated cost (£1–£2000)." },
      { status: 400 },
    );
  }

  const image = isValidImageUrl(uploadedImage)
    ? uploadedImage
    : DEFAULT_WISH_IMAGE_BY_CATEGORY[category] ?? DEFAULT_WISH_IMAGE_BY_CATEGORY.Other;

  const { guest, isNewSession, newSessionToken } = getOrCreateGuest(req);
  const db = getDb();
  const now = new Date().toISOString();

  const insertResult = db
    .prepare(`
      INSERT INTO wishes (
        owner_guest_id, name, is_anonymous, title, description,
        category, amount, location, image, progress, status, story, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'Pending review', '', ?)
    `)
    .run(
      guest.id,
      firstName,
      isAnonymous ? 1 : 0,
      title,
      description,
      category,
      amount,
      location,
      image,
      now,
    );

  const row = db
    .prepare("SELECT * FROM wishes WHERE id = ?")
    .get(Number(insertResult.lastInsertRowid)) as WishRow;

  const res = NextResponse.json(
    {
      wish: mapWishRow(row, guest.id, new Set()),
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
