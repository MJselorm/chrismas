import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  mapMemoryRow,
  type TreeMemoryRow,
  type TreeRow,
} from "@/lib/queries";
import {
  attachSessionCookie,
  getOrCreateGuest,
  isValidImageUrl,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";
import {
  DECORATION_OPTIONS,
  MEMORY_TYPES,
  getThemeConfig,
  pickOrnamentPosition,
  type DecorationType,
  type MemoryType,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_DECORATIONS = new Set<string>(DECORATION_OPTIONS.map((d) => d.id));
const VALID_MEMORY_TYPES = new Set<string>(MEMORY_TYPES.map((m) => m.id));

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { token } = await context.params;
  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();

  const treeRow = await db
    .prepare("SELECT * FROM memory_trees WHERE share_token = ?")
    .get<TreeRow>(token);

  if (!treeRow) {
    return NextResponse.json({ error: "Memory tree not found." }, { status: 404 });
  }

  const isOwner = Boolean(
    treeRow.owner_guest_id && treeRow.owner_guest_id === guest.id,
  );

  if (treeRow.privacy === "private" && !isOwner) {
    return NextResponse.json(
      { error: "This Memory Tree is private." },
      { status: 403 },
    );
  }

  if (!treeRow.allow_contributions && !isOwner) {
    return NextResponse.json(
      { error: "New contributions are currently paused by the tree owner." },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const message = sanitizeText(body.message, 600);
  const isAnonymous = Boolean(body.isAnonymous);
  const rawDisplayName = sanitizeText(body.displayName, 60);
  const displayName = isAnonymous
    ? "Anonymous friend"
    : rawDisplayName || guest.display_name || "A dear friend";

  const rawMemoryType = sanitizeText(body.memoryType, 30);
  const memoryType: MemoryType = VALID_MEMORY_TYPES.has(rawMemoryType)
    ? (rawMemoryType as MemoryType)
    : "memory";

  const rawDecoration = sanitizeText(body.decorationType, 30);
  const decorationType: DecorationType = VALID_DECORATIONS.has(rawDecoration)
    ? (rawDecoration as DecorationType)
    : "ornament";

  const theme = getThemeConfig(treeRow.theme);
  const rawColor = sanitizeText(body.decorationColor, 20);
  const decorationColor = /^#[0-9a-fA-F]{6}$/.test(rawColor)
    ? rawColor
    : theme.accentSwatches[0];

  const rawImageUrl = sanitizeText(body.imageUrl, 300);
  const imageUrl = rawImageUrl && isValidImageUrl(rawImageUrl) ? rawImageUrl : null;

  if (!message || message.length < 2) {
    return NextResponse.json(
      { error: "Please write a short message or memory." },
      { status: 400 },
    );
  }

  // Pick deterministic ornament coordinate inside tree silhouette
  const countRow = await db
    .prepare(
      decorationType === "gift"
        ? "SELECT COUNT(*) as count FROM tree_memories WHERE tree_id = ? AND decoration_type = 'gift'"
        : "SELECT COUNT(*) as count FROM tree_memories WHERE tree_id = ? AND decoration_type != 'gift'",
    )
    .get<{ count: string }>(treeRow.id);

  if (!countRow) {
    throw new Error("Could not count existing memory tree decorations.");
  }

  const pos = pickOrnamentPosition(decorationType, Number(countRow.count));

  const approvalStatus =
    treeRow.require_approval && !isOwner ? "pending" : "approved";
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  await db.prepare(`
    INSERT INTO tree_memories (
      id, tree_id, contributor_guest_id, memory_type, display_name,
      message, image_url, decoration_type, decoration_color,
      pos_x, pos_y, is_anonymous, approval_status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    treeRow.id,
    guest.id,
    memoryType,
    displayName,
    message,
    imageUrl,
    decorationType,
    decorationColor,
    pos.x,
    pos.y,
    isAnonymous,
    approvalStatus,
    now,
  );

  await db.prepare("UPDATE memory_trees SET updated_at = ? WHERE id = ?").run(
    now,
    treeRow.id,
  );

  const created = await db
    .prepare("SELECT * FROM tree_memories WHERE id = ?")
    .get<TreeMemoryRow>(id);

  if (!created) {
    throw new Error("Could not read the newly created memory.");
  }

  const res = NextResponse.json(
    {
      memory: mapMemoryRow(created, guest.id),
      requiresApproval: approvalStatus === "pending",
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
