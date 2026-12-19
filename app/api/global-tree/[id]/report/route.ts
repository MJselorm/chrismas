import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { REPORT_REASONS } from "@/lib/global-tree-constants";
import {
  attachSessionCookie,
  getOrCreateGuest,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";

export const dynamic = "force-dynamic";

const AUTO_HIDE_REPORT_THRESHOLD = 3;
const VALID_REASONS = new Set<string>(REPORT_REASONS);

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

export async function POST(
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

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const rawReason = sanitizeText(body.reason, 80);
  const reason = VALID_REASONS.has(rawReason) ? rawReason : "Other";
  const details = sanitizeText(body.details, 300);

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);

  try {
    const result = await withTransaction(async (tx) => {
      const contrib = await tx
        .prepare(
          "SELECT id, report_count, moderation_status FROM global_tree_contributions WHERE id = ? FOR UPDATE",
        )
        .get<{ id: string; report_count: number; moderation_status: string }>(id);

      if (!contrib) {
        return { notFound: true as const };
      }

      await tx
        .prepare(`
          INSERT INTO global_tree_reports (id, contribution_id, reporter_guest_id, reason, details, status)
          VALUES (?, ?, ?, ?, ?, 'open')
        `)
        .run(crypto.randomUUID(), id, guest.id, reason, details);

      const nextCount = Number(contrib.report_count ?? 0) + 1;
      const nextStatus =
        nextCount >= AUTO_HIDE_REPORT_THRESHOLD && contrib.moderation_status !== "removed"
          ? "hidden"
          : contrib.moderation_status === "visible"
            ? "flagged"
            : contrib.moderation_status;

      await tx
        .prepare(`
          UPDATE global_tree_contributions
          SET report_count = ?, moderation_status = ?
          WHERE id = ?
        `)
        .run(nextCount, nextStatus, id);

      return { notFound: false as const, reportCount: nextCount, status: nextStatus };
    });

    if (result.notFound) {
      return NextResponse.json({ error: "Contribution not found." }, { status: 404 });
    }

    const res = NextResponse.json(
      {
        ok: true,
        autoHidden: result.status === "hidden",
        message:
          result.status === "hidden"
            ? "Thank you. This contribution has been temporarily hidden pending administrator review."
            : "Thank you for helping keep the Global Tree safe. Our moderators will review this report.",
      },
      { status: 201 },
    );

    if (isNewSession && newSessionToken) {
      attachSessionCookie(req, res, newSessionToken);
    }
    return res;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "You have already reported this contribution. Thank you!" },
        { status: 409 },
      );
    }
    throw error;
  }
}
