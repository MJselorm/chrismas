import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "./db";
import type { GuestProfilePublicDTO } from "./types";

export const SESSION_COOKIE_NAME = "cwb_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days
const RETURN_VISIT_THRESHOLD_MS = 1000 * 60 * 30; // 30 minutes

export type GuestRow = {
  id: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  visit_count: number;
  created_at: string;
  last_seen_at: string;
};

export type ResolvedGuest = {
  guest: GuestRow;
  isNewSession: boolean;
  newSessionToken?: string;
};

export function hashSecret(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function generateShareToken(): string {
  // 96 bits of entropy, URL-safe, unguessable
  return crypto.randomBytes(12).toString("base64url");
}

function getUserAgentLabel(req: NextRequest): string {
  const ua = req.headers.get("user-agent") ?? "";
  if (/Edg\//i.test(ua)) return "Edge browser";
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return "Chrome browser";
  if (/Firefox\//i.test(ua)) return "Firefox browser";
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return "Safari browser";
  return "Browser";
}

function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0].trim() === "https";
  }
  return req.nextUrl.protocol === "https:";
}

export function attachSessionCookie(
  req: NextRequest,
  res: NextResponse,
  rawSessionToken: string,
): void {
  res.cookies.set(SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: isHttpsRequest(req),
  });
}

export function createSessionForGuest(
  guestId: string,
  req: NextRequest,
): { rawToken: string; expiresAt: string } {
  const db = getDb();
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashSecret(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);

  db.prepare(`
    INSERT INTO guest_sessions (
      id, guest_id, token_hash, user_agent_label, expires_at, created_at, last_used_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    guestId,
    tokenHash,
    getUserAgentLabel(req),
    expires.toISOString(),
    now.toISOString(),
    now.toISOString(),
  );

  return { rawToken, expiresAt: expires.toISOString() };
}

export function getOptionalGuest(req: NextRequest): GuestRow | null {
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 20 || rawToken.length > 128) {
    return null;
  }

  const db = getDb();
  const tokenHash = hashSecret(rawToken);
  const now = new Date().toISOString();

  const row = db
    .prepare(`
      SELECT g.id, g.display_name, g.email, g.phone, g.visit_count, g.created_at, g.last_seen_at,
             s.id as session_id, s.expires_at
      FROM guest_sessions s
      JOIN guest_profiles g ON g.id = s.guest_id
      WHERE s.token_hash = ? AND s.expires_at > ?
    `)
    .get(tokenHash, now) as (GuestRow & { session_id: string; expires_at: string }) | undefined;

  if (!row) {
    return null;
  }

  // Update last_seen_at and visit_count when returning after a gap
  const lastSeenMs = Date.parse(row.last_seen_at);
  const nowMs = Date.now();
  const shouldIncrementVisit =
    Number.isFinite(lastSeenMs) && nowMs - lastSeenMs > RETURN_VISIT_THRESHOLD_MS;

  if (shouldIncrementVisit) {
    db.prepare(`
      UPDATE guest_profiles
      SET visit_count = visit_count + 1, last_seen_at = ?
      WHERE id = ?
    `).run(now, row.id);
    row.visit_count += 1;
    row.last_seen_at = now;
  } else {
    db.prepare("UPDATE guest_profiles SET last_seen_at = ? WHERE id = ?").run(
      now,
      row.id,
    );
  }

  db.prepare("UPDATE guest_sessions SET last_used_at = ? WHERE id = ?").run(
    now,
    row.session_id,
  );

  return {
    id: row.id,
    display_name: row.display_name,
    email: row.email,
    phone: row.phone,
    visit_count: row.visit_count,
    created_at: row.created_at,
    last_seen_at: row.last_seen_at,
  };
}

export function getOrCreateGuest(req: NextRequest): ResolvedGuest {
  const existing = getOptionalGuest(req);
  if (existing) {
    return { guest: existing, isNewSession: false };
  }

  const db = getDb();
  const now = new Date().toISOString();
  const guestId = crypto.randomUUID();

  db.prepare(`
    INSERT INTO guest_profiles (id, display_name, email, phone, visit_count, created_at, last_seen_at)
    VALUES (?, '', NULL, NULL, 1, ?, ?)
  `).run(guestId, now, now);

  const session = createSessionForGuest(guestId, req);

  return {
    guest: {
      id: guestId,
      display_name: "",
      email: null,
      phone: null,
      visit_count: 1,
      created_at: now,
      last_seen_at: now,
    },
    isNewSession: true,
    newSessionToken: session.rawToken,
  };
}

export function toPublicGuestDTO(guest: GuestRow): GuestProfilePublicDTO {
  const hasProfileInfo = Boolean(
    guest.display_name.trim() || guest.email || guest.phone,
  );
  return {
    displayName: guest.display_name,
    email: guest.email ?? "",
    phone: guest.phone ?? "",
    hasProfileInfo,
    isReturningVisitor: guest.visit_count > 1,
    visitCount: guest.visit_count,
    createdAt: guest.created_at,
    lastSeenAt: guest.last_seen_at,
  };
}

export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    // Allow non-browser / same-origin requests without Origin header (e.g. curl tests, server fetch)
    return true;
  }
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function isValidImageUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith("/api/uploads/")) {
    return /^\/api\/uploads\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/.test(url);
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function detectImageExtension(buffer: Uint8Array): "png" | "jpg" | "gif" | "webp" | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  // GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return "gif";
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}
