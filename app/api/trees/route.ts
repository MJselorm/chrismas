import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mapTreeRow, type TreeRow } from "@/lib/queries";
import {
  attachSessionCookie,
  generateShareToken,
  getOrCreateGuest,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";
import {
  TREE_BACKGROUNDS,
  TREE_THEMES,
  type TreeBackgroundId,
  type TreePrivacy,
  type TreeThemeId,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_THEMES = new Set<string>(TREE_THEMES.map((t) => t.id));
const VALID_BACKGROUNDS = new Set<string>(TREE_BACKGROUNDS.map((b) => b.id));
const VALID_PRIVACY = new Set<string>(["public", "unlisted", "private"]);

export async function GET(req: NextRequest) {
  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();
  const mineOnly = req.nextUrl.searchParams.get("mine") === "1";

  const rows = mineOnly
    ? (await db
        .prepare(`
          SELECT t.*,
            (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'approved') as memory_count,
            (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'pending') as pending_count
          FROM memory_trees t
          WHERE t.owner_guest_id = ?
          ORDER BY t.updated_at DESC
        `)
        .all<TreeRow>(guest.id))
    : (await db
        .prepare(`
          SELECT t.*,
            (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'approved') as memory_count,
            (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'pending') as pending_count
          FROM memory_trees t
          WHERE t.privacy = 'public' OR t.is_demo = true
          ORDER BY t.is_demo DESC, t.created_at DESC
          LIMIT 24
        `)
        .all<TreeRow>());

  const res = NextResponse.json({
    trees: rows.map((row) => mapTreeRow(row, guest.id)),
  });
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

  const name = sanitizeText(body.name, 90);
  const personalMessage = sanitizeText(body.personalMessage, 500);
  const rawTheme = sanitizeText(body.theme, 30);
  const rawBackground = sanitizeText(body.background, 30);
  const rawPrivacy = sanitizeText(body.privacy, 20);

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Please give your Christmas Memory Tree a name." },
      { status: 400 },
    );
  }

  const theme: TreeThemeId = VALID_THEMES.has(rawTheme)
    ? (rawTheme as TreeThemeId)
    : "traditional";
  const background: TreeBackgroundId = VALID_BACKGROUNDS.has(rawBackground)
    ? (rawBackground as TreeBackgroundId)
    : "midnight-pine";
  const privacy: TreePrivacy = VALID_PRIVACY.has(rawPrivacy)
    ? (rawPrivacy as TreePrivacy)
    : "unlisted";
  const allowContributions =
    body.allowContributions === undefined ? true : Boolean(body.allowContributions);
  const requireApproval = Boolean(body.requireApproval);

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();
  const id = crypto.randomUUID();
  const shareToken = generateShareToken();
  const now = new Date().toISOString();

  await db.prepare(`
    INSERT INTO memory_trees (
      id, owner_guest_id, name, theme, background, personal_message,
      share_token, privacy, allow_contributions, require_approval, is_demo,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    id,
    guest.id,
    name,
    theme,
    background,
    personalMessage,
    shareToken,
    privacy,
    allowContributions,
    requireApproval,
    now,
    now,
  );

  const created = await db
    .prepare(`
      SELECT t.*, 0 as memory_count, 0 as pending_count
      FROM memory_trees t
      WHERE t.id = ?
    `)
    .get<TreeRow>(id);

  if (!created) {
    throw new Error("Could not read the newly created memory tree.");
  }

  const res = NextResponse.json(
    {
      tree: mapTreeRow(created, guest.id),
    },
    { status: 201 },
  );

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}
