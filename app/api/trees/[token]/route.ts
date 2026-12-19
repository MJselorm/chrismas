import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  mapMemoryRow,
  mapTreeRow,
  type TreeMemoryRow,
  type TreeRow,
} from "@/lib/queries";
import {
  attachSessionCookie,
  getOptionalGuest,
  getOrCreateGuest,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";
import { TREE_BACKGROUNDS, TREE_THEMES } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_THEMES = new Set<string>(TREE_THEMES.map((t) => t.id));
const VALID_BACKGROUNDS = new Set<string>(TREE_BACKGROUNDS.map((b) => b.id));
const VALID_PRIVACY = new Set<string>(["public", "unlisted", "private"]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  if (!token || token.length > 100) {
    return NextResponse.json({ error: "Tree not found." }, { status: 404 });
  }

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();

  const treeRow = await db
    .prepare(`
      SELECT t.*,
        (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'approved') as memory_count,
        (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'pending') as pending_count
      FROM memory_trees t
      WHERE t.share_token = ?
    `)
    .get<TreeRow>(token);

  if (!treeRow) {
    return NextResponse.json({ error: "Memory tree not found." }, { status: 404 });
  }

  const isOwner = Boolean(
    treeRow.owner_guest_id && treeRow.owner_guest_id === guest.id,
  );

  if (treeRow.privacy === "private" && !isOwner) {
    const res = NextResponse.json(
      { error: "This Memory Tree is private to its owner." },
      { status: 403 },
    );
    if (isNewSession && newSessionToken) {
      attachSessionCookie(req, res, newSessionToken);
    }
    return res;
  }

  const memoryRows = isOwner
    ? (await db
        .prepare(`
          SELECT * FROM tree_memories
          WHERE tree_id = ? AND approval_status != 'rejected'
          ORDER BY created_at ASC
        `)
        .all<TreeMemoryRow>(treeRow.id))
    : (await db
        .prepare(`
          SELECT * FROM tree_memories
          WHERE tree_id = ?
            AND (approval_status = 'approved' OR (approval_status = 'pending' AND contributor_guest_id = ?))
          ORDER BY created_at ASC
        `)
        .all<TreeMemoryRow>(treeRow.id, guest.id));

  const res = NextResponse.json({
    tree: mapTreeRow(treeRow, guest.id),
    memories: memoryRows.map((m) => mapMemoryRow(m, guest.id)),
  });

  if (isNewSession && newSessionToken) {
    attachSessionCookie(req, res, newSessionToken);
  }
  return res;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const guest = await getOptionalGuest(req);
  if (!guest) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { token } = await context.params;
  const db = getDb();

  const treeRow = await db
    .prepare("SELECT * FROM memory_trees WHERE share_token = ?")
    .get<TreeRow>(token);

  if (!treeRow) {
    return NextResponse.json({ error: "Memory tree not found." }, { status: 404 });
  }

  if (!treeRow.owner_guest_id || treeRow.owner_guest_id !== guest.id) {
    return NextResponse.json(
      { error: "Only the tree owner can update these settings." },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const name =
    body.name !== undefined ? sanitizeText(body.name, 90) : treeRow.name;
  const personalMessage =
    body.personalMessage !== undefined
      ? sanitizeText(body.personalMessage, 500)
      : treeRow.personal_message;
  const theme =
    body.theme !== undefined && VALID_THEMES.has(String(body.theme))
      ? String(body.theme)
      : treeRow.theme;
  const background =
    body.background !== undefined && VALID_BACKGROUNDS.has(String(body.background))
      ? String(body.background)
      : treeRow.background;
  const privacy =
    body.privacy !== undefined && VALID_PRIVACY.has(String(body.privacy))
      ? String(body.privacy)
      : treeRow.privacy;
  const allowContributions =
    body.allowContributions !== undefined
      ? body.allowContributions
        ? true
        : false
      : treeRow.allow_contributions;
  const requireApproval =
    body.requireApproval !== undefined
      ? body.requireApproval
        ? true
        : false
      : treeRow.require_approval;

  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Tree name must be at least 2 characters." },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  await db.prepare(`
    UPDATE memory_trees
    SET name = ?, personal_message = ?, theme = ?, background = ?,
        privacy = ?, allow_contributions = ?, require_approval = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    personalMessage,
    theme,
    background,
    privacy,
    allowContributions,
    requireApproval,
    now,
    treeRow.id,
  );

  const updated = await db
    .prepare(`
      SELECT t.*,
        (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'approved') as memory_count,
        (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'pending') as pending_count
      FROM memory_trees t
      WHERE t.id = ?
    `)
    .get<TreeRow>(treeRow.id);

  if (!updated) {
    throw new Error("Could not read the updated memory tree.");
  }

  return NextResponse.json({ tree: mapTreeRow(updated, guest.id) });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const guest = await getOptionalGuest(req);
  if (!guest) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { token } = await context.params;
  const db = getDb();

  const treeRow = await db
    .prepare("SELECT * FROM memory_trees WHERE share_token = ?")
    .get<TreeRow>(token);

  if (!treeRow) {
    return NextResponse.json({ error: "Memory tree not found." }, { status: 404 });
  }

  if (!treeRow.owner_guest_id || treeRow.owner_guest_id !== guest.id) {
    return NextResponse.json(
      { error: "Only the tree owner can delete this tree." },
      { status: 403 },
    );
  }

  await db.prepare("DELETE FROM memory_trees WHERE id = ?").run(treeRow.id);
  return NextResponse.json({ ok: true });
}
