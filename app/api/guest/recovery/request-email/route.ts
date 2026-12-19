import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  generateOpaqueToken,
  hashSecret,
  isValidEmail,
  sanitizeText,
  verifySameOrigin,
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
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = sanitizeText(body.email, 200).toLowerCase();
  if (!email || !isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const db = getDb();
  const matchedGuest = await db
    .prepare(`
      SELECT id FROM guest_profiles
      WHERE lower(email) = ?
      ORDER BY last_seen_at DESC
      LIMIT 1
    `)
    .get<{ id: string }>(email);

  // Always return the exact same message so attackers cannot enumerate emails.
  if (matchedGuest) {
    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashSecret(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 1000 * 60 * 60); // 1 hour

    await db.prepare(`
      INSERT INTO guest_recovery_tokens (
        id, guest_id, token_hash, purpose, label, expires_at, created_at
      ) VALUES (?, ?, ?, 'email_recovery', ?, ?, ?)
    `    ).run(
      crypto.randomUUID(),
      matchedGuest.id,
      tokenHash,
      `Email recovery (${email.replace(/(.{2}).+(@.+)/, "$1***$2")})`,
      expiresAt.toISOString(),
      now.toISOString(),
    );

    // Note: No raw token is returned in the API response or exposed publicly.
    // When SMTP/email delivery is configured in production, dispatch `/recover/${rawToken}`.
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[Recovery Email Prepared] /recover/${rawToken} (expires ${expiresAt.toISOString()})`,
      );
    }
  }

  return NextResponse.json({
    ok: true,
    message:
      "If a guest profile has that email saved, a single-use recovery link has been prepared (valid for 1 hour). Note: outbound email delivery requires configuring an email provider in deployment; use your saved private access link anytime in this preview.",
  });
}
