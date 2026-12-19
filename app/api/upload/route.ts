import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { UPLOADS_DIR, getDb } from "@/lib/db";
import {
  attachSessionCookie,
  detectImageExtension,
  getOrCreateGuest,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  // Ensure DB & uploads dir exist
  getDb();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload request." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image must be between 1 byte and 5 MB." },
      { status: 400 },
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);
  const ext = detectImageExtension(buffer);

  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported image format. Please upload PNG, JPEG, WebP, or GIF." },
      { status: 400 },
    );
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(targetPath, buffer);

  const { isNewSession, newSessionToken } = getOrCreateGuest(req);
  const res = NextResponse.json(
    {
      url: `/api/uploads/${filename}`,
      filename,
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
