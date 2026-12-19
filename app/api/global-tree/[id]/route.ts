import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminRequest } from "@/lib/moderation";
import { getOptionalGuest, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "Invalid contribution id." }, { status: 400 });
  }

  const isAdmin = isAdminRequest(req);
  const guest = await getOptionalGuest(req);

  if (!isAdmin && !guest) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = getDb();
  const row = await db
    .prepare("SELECT id, contributor_guest_id FROM global_tree_contributions WHERE id = ?")
    .get<{ id: string; contributor_guest_id: string | null }>(id);

  if (!row) {
    return NextResponse.json({ error: "Contribution not found." }, { status: 404 });
  }

  const isOwner = Boolean(
    guest && row.contributor_guest_id && row.contributor_guest_id === guest.id,
  );

  if (!isAdmin && !isOwner) {
    return NextResponse.json(
      { error: "You can only remove your own contribution." },
      { status: 403 },
    );
  }

  await db.prepare("DELETE FROM global_tree_contributions WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
