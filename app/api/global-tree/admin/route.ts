import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mapGlobalTreeRow, type GlobalTreeRow } from "@/lib/global-tree-queries";
import {
  attachAdminCookie,
  clearAdminCookie,
  isAdminConfigured,
  isAdminRequest,
  verifyAdminKey,
} from "@/lib/moderation";
import { sanitizeText, verifySameOrigin } from "@/lib/security";
import type { GlobalTreeReportDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        authenticated: false,
        error:
          "Set GLOBAL_TREE_ADMIN_KEY (at least 32 characters) in your server environment to enable administrator moderation.",
      },
      { status: 503 },
    );
  }

  if (!isAdminRequest(req)) {
    return NextResponse.json(
      { configured: true, authenticated: false, error: "Admin sign-in required." },
      { status: 401 },
    );
  }

  const db = getDb();
  const contributions = await db
    .prepare(`
      SELECT *
      FROM global_tree_contributions
      ORDER BY
        CASE moderation_status
          WHEN 'flagged' THEN 0
          WHEN 'hidden' THEN 1
          WHEN 'visible' THEN 2
          ELSE 3
        END,
        report_count DESC,
        created_at DESC
    `)
    .all<GlobalTreeRow>();

  const reports = await db
    .prepare(`
      SELECT r.id, r.contribution_id, r.reason, r.details, r.status, r.created_at,
             c.message as contribution_message,
             c.display_name as contribution_display_name,
             c.is_anonymous as contribution_is_anon
      FROM global_tree_reports r
      JOIN global_tree_contributions c ON c.id = r.contribution_id
      ORDER BY
        CASE WHEN r.status = 'open' THEN 0 ELSE 1 END,
        r.created_at DESC
      LIMIT 100
    `)
    .all<{
    id: string;
    contribution_id: string;
    reason: string;
    details: string;
    status: "open" | "resolved" | "dismissed";
    created_at: string;
    contribution_message: string;
    contribution_display_name: string;
    contribution_is_anon: boolean;
  }>();

  const mappedReports: GlobalTreeReportDTO[] = reports.map((r) => ({
    id: r.id,
    contributionId: r.contribution_id,
    reason: r.reason,
    details: r.details,
    status: r.status,
    createdAt: r.created_at,
    contributionMessage: r.contribution_message,
    contributionDisplayName: r.contribution_is_anon
      ? "Anonymous friend"
      : r.contribution_display_name,
  }));

  return NextResponse.json({
    configured: true,
    authenticated: true,
    contributions: contributions.map((c) => mapGlobalTreeRow(c, null)),
    reports: mappedReports,
    stats: {
      total: contributions.length,
      visible: contributions.filter((c) => c.moderation_status === "visible").length,
      flagged: contributions.filter((c) => c.moderation_status === "flagged").length,
      hidden: contributions.filter((c) => c.moderation_status === "hidden").length,
      removed: contributions.filter((c) => c.moderation_status === "removed").length,
      openReports: mappedReports.filter((r) => r.status === "open").length,
    },
  });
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

  if (body.action === "logout") {
    const res = NextResponse.json({ ok: true });
    clearAdminCookie(res);
    return res;
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "GLOBAL_TREE_ADMIN_KEY must be configured with at least 32 characters.",
      },
      { status: 503 },
    );
  }

  const candidate = sanitizeText(body.adminKey, 200);
  if (!verifyAdminKey(candidate)) {
    return NextResponse.json({ error: "Incorrect administrator key." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, authenticated: true });
  attachAdminCookie(req, res);
  return res;
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const db = getDb();

  if (body.kind === "report") {
    const reportId = sanitizeText(body.id, 80);
    const status = sanitizeText(body.status, 20);
    if (!reportId || (status !== "resolved" && status !== "dismissed")) {
      return NextResponse.json({ error: "Invalid report update." }, { status: 400 });
    }
    await db
      .prepare("UPDATE global_tree_reports SET status = ? WHERE id = ?")
      .run(status, reportId);
    return NextResponse.json({ ok: true });
  }

  const contributionId = sanitizeText(body.id, 80);
  const moderationStatus = sanitizeText(body.moderationStatus, 20);
  if (
    !contributionId ||
    !["visible", "flagged", "hidden", "removed"].includes(moderationStatus)
  ) {
    return NextResponse.json({ error: "Invalid moderation update." }, { status: 400 });
  }

  if (moderationStatus === "removed" && body.freeSlot === true) {
    await db
      .prepare("DELETE FROM global_tree_contributions WHERE id = ?")
      .run(contributionId);
    return NextResponse.json({ ok: true, freedSlot: true });
  }

  await db
    .prepare(
      "UPDATE global_tree_contributions SET moderation_status = ? WHERE id = ?",
    )
    .run(moderationStatus, contributionId);

  if (moderationStatus === "visible") {
    await db
      .prepare(
        "UPDATE global_tree_reports SET status = 'dismissed' WHERE contribution_id = ? AND status = 'open'",
      )
      .run(contributionId);
  } else if (moderationStatus === "hidden" || moderationStatus === "removed") {
    await db
      .prepare(
        "UPDATE global_tree_reports SET status = 'resolved' WHERE contribution_id = ? AND status = 'open'",
      )
      .run(contributionId);
  }

  return NextResponse.json({ ok: true });
}
