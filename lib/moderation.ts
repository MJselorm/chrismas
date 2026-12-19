import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { REPORT_REASONS } from "./global-tree-constants";

export { REPORT_REASONS };

const ADMIN_COOKIE_NAME = "cwb_global_tree_moderator";
const ADMIN_SESSION_SECONDS = 60 * 60 * 8;
const MIN_ADMIN_KEY_LENGTH = 32;

function getAdminKey(): string {
  return process.env.GLOBAL_TREE_ADMIN_KEY ?? "";
}

function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers.get("x-forwarded-proto");
  return forwardedProto
    ? forwardedProto.split(",")[0].trim() === "https"
    : req.nextUrl.protocol === "https:";
}

function signExpiry(expiry: string, key: string): string {
  return crypto.createHmac("sha256", key).update(expiry).digest("base64url");
}

export function isAdminConfigured(): boolean {
  return getAdminKey().length >= MIN_ADMIN_KEY_LENGTH;
}

export function verifyAdminKey(candidate: string): boolean {
  const key = getAdminKey();
  if (key.length < MIN_ADMIN_KEY_LENGTH) return false;

  const expected = crypto.createHash("sha256").update(key).digest();
  const actual = crypto.createHash("sha256").update(candidate).digest();
  return crypto.timingSafeEqual(expected, actual);
}

export function attachAdminCookie(req: NextRequest, res: NextResponse): void {
  const key = getAdminKey();
  if (key.length < MIN_ADMIN_KEY_LENGTH) {
    throw new Error("Global Tree administrator access is not configured.");
  }

  const expiry = String(Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS);
  res.cookies.set(ADMIN_COOKIE_NAME, `${expiry}.${signExpiry(expiry, key)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: ADMIN_SESSION_SECONDS,
  });
}

export function clearAdminCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export function isAdminRequest(req: NextRequest): boolean {
  const key = getAdminKey();
  if (key.length < MIN_ADMIN_KEY_LENGTH) return false;

  const value = req.cookies.get(ADMIN_COOKIE_NAME)?.value ?? "";
  const separator = value.indexOf(".");
  if (separator <= 0) return false;

  const expiry = value.slice(0, separator);
  const signature = value.slice(separator + 1);
  if (!/^\d{10}$/.test(expiry) || !signature) return false;

  const expirySeconds = Number(expiry);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(expirySeconds) ||
    expirySeconds <= nowSeconds ||
    expirySeconds > nowSeconds + ADMIN_SESSION_SECONDS + 60
  ) {
    return false;
  }

  const expected = Buffer.from(signExpiry(expiry, key));
  const actual = Buffer.from(signature);
  return (
    expected.length === actual.length &&
    crypto.timingSafeEqual(expected, actual)
  );
}

export function checkGlobalContentSafety(
  input: string,
  minLength = 2,
  maxLength = 500,
): { ok: true } | { ok: false; reason: string } {
  const text = input.normalize("NFKC").trim();
  if (text.length < minLength || text.length > maxLength) {
    return {
      ok: false,
      reason: `Your contribution must be between ${minLength} and ${maxLength} characters.`,
    };
  }

  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text)) {
    return {
      ok: false,
      reason: "Please remove email addresses to protect your privacy.",
    };
  }

  if (
    /\b\d{8,15}\b/.test(text) ||
    /(?:^|[^\w])(?:\+?\d{1,3}[\s().-]?)?(?:\(?\d{2,4}\)?[\s.-])?\d{3,4}[\s.-]\d{3,4}(?:$|[^\w])/.test(
      text,
    )
  ) {
    return {
      ok: false,
      reason: "Please remove phone numbers to protect your privacy.",
    };
  }

  if (
    /\b\d{1,6}\s+(?:[a-z0-9.'-]+\s+){0,4}(?:street|st|road|rd|avenue|ave|boulevard|blvd|lane|ln|drive|dr|court|ct|way)\b/i.test(
      text,
    )
  ) {
    return {
      ok: false,
      reason: "Please remove street addresses to protect your privacy.",
    };
  }

  if (
    /\b(?:fuck(?:ing|ed|er|ers)?|shit(?:ty)?|bitch(?:es)?|asshole|bastard|cunt|dickhead)\b/i.test(
      text,
    )
  ) {
    return {
      ok: false,
      reason: "Please keep your contribution kind and appropriate for everyone.",
    };
  }

  return { ok: true };
}