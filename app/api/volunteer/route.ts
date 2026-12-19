import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  attachSessionCookie,
  getOrCreateGuest,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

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

  const title = sanitizeText(body.title, 100) || "Community gift-wrapping & sorting";
  const description =
    sanitizeText(body.description, 300) ||
    "Helping pack wishes and spread local Christmas cheer.";
  const hours = Math.min(40, Math.max(0.5, Number(body.hours) || 2));

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.prepare(`
    INSERT INTO volunteer_activities (id, guest_id, title, description, hours, status, created_at)
    VALUES (?, ?, ?, ?, ?, 'Pledged', ?)
  `).run(id, guest.id, title, description, hours, now);

  const res = NextResponse.json(
    {
      activity: {
        id,
        title,
        description,
        hours,
        status: "Pledged",
        createdAt: now,
      },
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
