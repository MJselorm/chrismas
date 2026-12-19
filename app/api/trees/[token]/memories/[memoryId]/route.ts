import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  mapMemoryRow,
  type TreeMemoryRow,
  type TreeRow,
} from "@/lib/queries";
import { getOptionalGuest, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string; memoryId: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const guest = await getOptionalGuest(req);
  if (!guest) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { token, memoryId } = await context.params;
  const db = getDb();

  const treeRow = await db
    .prepare("SELECT * FROM memory_trees WHERE share_token = ?")
    .get<TreeRow>(token);

  if (!treeRow) {
    return NextResponse.json({ error: "Memory tree not found." }, { status: 404 });
  }

  if (!treeRow.owner_guest_id || treeRow.owner_guest_id !== guest.id) {
    return NextResponse.json(
      { error: "Only the tree owner can moderate memories." },
      { status: 403 },
    );
  }

  const memoryRow = await db
    .prepare("SELECT * FROM tree_memories WHERE id = ? AND tree_id = ?")
    .get<TreeMemoryRow>(memoryId, treeRow.id);

  if (!memoryRow) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const status = String(body.approvalStatus);
  if (status !== "approved" && status !== "pending" && status !== "rejected") {
    return NextResponse.json({ error: "Invalid approval status." }, { status: 400 });
  }

  await db.prepare("UPDATE tree_memories SET approval_status = ? WHERE id = ?").run(
    status,
    memoryId,
  );
  await db.prepare("UPDATE memory_trees SET updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    treeRow.id,
  );

  const updated = await db
    .prepare("SELECT * FROM tree_memories WHERE id = ?")
    .get<TreeMemoryRow>(memoryId);

  if (!updated) {
    throw new Error("Could not read the moderated memory.");
  }

  return NextResponse.json({ memory: mapMemoryRow(updated, guest.id) });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ token: string; memoryId: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const guest = await getOptionalGuest(req);
  if (!guest) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { token, memoryId } = await context.params;
  const db = getDb();

  const treeRow = await db
    .prepare("SELECT * FROM memory_trees WHERE share_token = ?")
    .get<TreeRow>(token);

  if (!treeRow) {
    return NextResponse.json({ error: "Memory tree not found." }, { status: 404 });
  }

  const memoryRow = await db
    .prepare("SELECT * FROM tree_memories WHERE id = ? AND tree_id = ?")
    .get<TreeMemoryRow>(memoryId, treeRow.id);

  if (!memoryRow) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  const isOwner = Boolean(
    treeRow.owner_guest_id && treeRow.owner_guest_id === guest.id,
  );
  const isContributor = Boolean(
    memoryRow.contributor_guest_id && memoryRow.contributor_guest_id === guest.id,
  );

  if (!isOwner && !isContributor) {
    return NextResponse.json(
      { error: "You do not have permission to delete this memory." },
      { status: 403 },
    );
  }

  await db.prepare("DELETE FROM tree_memories WHERE id = ?").run(memoryId);
  await db.prepare("UPDATE memory_trees SET updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    treeRow.id,
  );

  return NextResponse.json({ ok: true });
}
