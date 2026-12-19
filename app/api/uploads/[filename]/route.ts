import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { UPLOADS_DIR, getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;

  // Strict allowlist regex prevents path traversal
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/.test(filename)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  getDb();
  const resolvedBase = path.resolve(UPLOADS_DIR);
  const filePath = path.resolve(UPLOADS_DIR, filename);
  if (!filePath.startsWith(resolvedBase + path.sep)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const ext = filename.split(".").pop()?.toLowerCase() ?? "jpg";
  const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";
  const buffer = fs.readFileSync(filePath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
