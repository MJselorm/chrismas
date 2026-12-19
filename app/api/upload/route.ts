import crypto from "node:crypto";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  detectImageExtension,
  getOrCreateGuest,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MIME_BY_EXTENSION = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
} as const;

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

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

  const { isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const filename = `${crypto.randomUUID()}.${ext}`;
  const blob = await put(`wish-uploads/${filename}`, file, {
    access: "public",
    addRandomSuffix: false,
    contentType: MIME_BY_EXTENSION[ext],
  });

  const res = NextResponse.json(
    {
      url: blob.url,
      filename,
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
