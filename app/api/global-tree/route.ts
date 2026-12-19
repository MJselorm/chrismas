import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, withTransaction } from "@/lib/db";
import { mapGlobalTreeRow, type GlobalTreeRow } from "@/lib/global-tree-queries";
import {
  TOTAL_GLOBAL_SLOTS,
  getGlobalSlot,
  pickAvailableGlobalSlot,
} from "@/lib/global-tree-slots";
import { checkGlobalContentSafety } from "@/lib/moderation";
import {
  attachSessionCookie,
  getOrCreateGuest,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/security";
import {
  DECORATION_OPTIONS,
  MEMORY_TYPES,
  type DecorationType,
  type MemoryType,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_DECORATIONS = new Set<string>(DECORATION_OPTIONS.map((d) => d.id));
const VALID_MEMORY_TYPES = new Set<string>(MEMORY_TYPES.map((m) => m.id));
const ALLOWED_COLORS = new Set<string>([
  "#b13e42",
  "#d1a758",
  "#f4d786",
  "#2d6a4f",
  "#2a9d8f",
  "#7ca8bd",
  "#d9ebf2",
  "#f3e3c3",
  "#d64550",
  "#7f5af0",
  "#e9c46a",
  "#ffe6a3",
  "#ffffff",
]);

function isAllowedGlobalImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "public.blob.vercel-storage.com" ||
        url.hostname.endsWith(".public.blob.vercel-storage.com"))
    );
  } catch {
    return false;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

export async function GET(req: NextRequest) {
  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const db = getDb();

  const search = sanitizeText(req.nextUrl.searchParams.get("q"), 100).toLowerCase();
  const decorationFilter = sanitizeText(req.nextUrl.searchParams.get("decoration"), 30);
  const typeFilter = sanitizeText(req.nextUrl.searchParams.get("type"), 30);

  const [rows, occupiedRows] = await Promise.all([
    db
      .prepare(`
        SELECT *
        FROM global_tree_contributions
        WHERE moderation_status IN ('visible', 'flagged')
        ORDER BY created_at DESC
      `)
      .all<GlobalTreeRow>(),
    db
      .prepare("SELECT slot_index FROM global_tree_contributions")
      .all<{ slot_index: number }>(),
  ]);
  const occupiedSlots = occupiedRows.map((r) => Number(r.slot_index));

  // Filter for discovery while still returning occupiedSlots so open positions stay accurate
  const filtered = rows.filter((row) => {
    if (decorationFilter && decorationFilter !== "all" && row.decoration_type !== decorationFilter) {
      return false;
    }
    if (typeFilter && typeFilter !== "all" && row.memory_type !== typeFilter) {
      return false;
    }
    if (search) {
      const display = row.is_anonymous ? "anonymous friend" : row.display_name.toLowerCase();
      const hay = `${display} ${row.message.toLowerCase()} ${row.memory_type.toLowerCase()}`;
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const res = NextResponse.json({
    contributions: filtered.map((r) => mapGlobalTreeRow(r, guest.id)),
    totalCount: rows.length,
    filteredCount: filtered.length,
    totalSlots: TOTAL_GLOBAL_SLOTS,
    openSlotsCount: Math.max(0, TOTAL_GLOBAL_SLOTS - occupiedSlots.length),
    occupiedSlots,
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

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (rawMessage.length < 2 || rawMessage.length > 500) {
    return NextResponse.json(
      { error: "Your wish must be between 2 and 500 characters." },
      { status: 400 },
    );
  }
  const message = sanitizeText(rawMessage, 500);
  const safety = checkGlobalContentSafety(message);
  if (!safety.ok) {
    return NextResponse.json({ error: safety.reason }, { status: 400 });
  }

  if (body.isAnonymous !== undefined && typeof body.isAnonymous !== "boolean") {
    return NextResponse.json(
      { error: "Anonymous contribution must be selected as true or false." },
      { status: 400 },
    );
  }
  const isAnonymous = body.isAnonymous === true;
  const rawDisplayName =
    typeof body.displayName === "string" ? body.displayName.trim() : "";
  if (rawDisplayName.length > 50) {
    return NextResponse.json(
      { error: "Display names must be 50 characters or fewer." },
      { status: 400 },
    );
  }
  if (!isAnonymous && rawDisplayName) {
    const nameSafety = checkGlobalContentSafety(rawDisplayName, 1, 50);
    if (!nameSafety.ok) {
      return NextResponse.json(
        { error: "Please choose a respectful display name or post anonymously." },
        { status: 400 },
      );
    }
  }

  const rawMemoryType = sanitizeText(body.memoryType, 30);
  if (rawMemoryType && !VALID_MEMORY_TYPES.has(rawMemoryType)) {
    return NextResponse.json({ error: "Invalid contribution type." }, { status: 400 });
  }
  const memoryType: MemoryType = rawMemoryType
    ? (rawMemoryType as MemoryType)
    : "wish";

  const rawDecoration = sanitizeText(body.decorationType, 30);
  if (rawDecoration && !VALID_DECORATIONS.has(rawDecoration)) {
    return NextResponse.json({ error: "Invalid decoration type." }, { status: 400 });
  }
  const decorationType: DecorationType = rawDecoration
    ? (rawDecoration as DecorationType)
    : "ornament";

  const rawColor = sanitizeText(body.decorationColor, 20).toLowerCase();
  if (rawColor && !ALLOWED_COLORS.has(rawColor)) {
    return NextResponse.json({ error: "Invalid decoration color." }, { status: 400 });
  }
  const decorationColor = rawColor || "#b13e42";

  const rawImageUrl = sanitizeText(body.imageUrl, 500);
  const imageUrl =
    rawImageUrl && isAllowedGlobalImageUrl(rawImageUrl)
      ? rawImageUrl
      : null;
  if (rawImageUrl && !imageUrl) {
    return NextResponse.json(
      { error: "Photos must be uploaded through the secure image upload form." },
      { status: 400 },
    );
  }

  const requestedSlotRaw =
    body.slotIndex !== undefined && body.slotIndex !== null
      ? body.slotIndex
      : null;

  if (
    requestedSlotRaw !== null &&
    (typeof requestedSlotRaw !== "number" ||
      !Number.isInteger(requestedSlotRaw) ||
      !getGlobalSlot(requestedSlotRaw))
  ) {
    return NextResponse.json(
      { error: "Invalid tree decoration position." },
      { status: 400 },
    );
  }

  const { guest, isNewSession, newSessionToken } = await getOrCreateGuest(req);
  const displayName = isAnonymous
    ? "Anonymous friend"
    : rawDisplayName || "A friend";

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const createdRow = await withTransaction(async (tx) => {
      // Serialize slot selection; the unique constraint remains the final guarantee.
      await tx
        .prepare("SELECT pg_advisory_xact_lock(hashtext('global_christmas_tree'))")
        .get();
      const occupiedRows = await tx
        .prepare("SELECT slot_index FROM global_tree_contributions")
        .all<{ slot_index: number }>();
      const occupiedSet = new Set(occupiedRows.map((r) => Number(r.slot_index)));

      let targetSlot =
        requestedSlotRaw !== null ? getGlobalSlot(requestedSlotRaw) ?? null : null;

      if (targetSlot && occupiedSet.has(targetSlot.index)) {
        throw Object.assign(
          new Error("Someone just claimed that ornament spot! Please choose another open position."),
          { status: 409 },
        );
      }

      if (!targetSlot) {
        targetSlot = pickAvailableGlobalSlot(occupiedSet, decorationType);
      }

      if (!targetSlot) {
        throw Object.assign(
          new Error("All positions on the Global Christmas Tree are currently decorated!"),
          { status: 409 },
        );
      }

      await tx
        .prepare(`
          INSERT INTO global_tree_contributions (
            id, contributor_guest_id, slot_index, pos_x, pos_y,
            display_name, message, memory_type, decoration_type,
            decoration_color, image_url, is_anonymous, moderation_status,
            report_count, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'visible', 0, ?)
        `)
        .run(
          id,
          guest.id,
          targetSlot.index,
          targetSlot.x,
          targetSlot.y,
          displayName,
          message,
          memoryType,
          decorationType,
          decorationColor,
          imageUrl,
          isAnonymous,
          now,
        );

      return {
        id,
        contributor_guest_id: guest.id,
        slot_index: targetSlot.index,
        pos_x: targetSlot.x,
        pos_y: targetSlot.y,
        display_name: displayName,
        message,
        memory_type: memoryType,
        decoration_type: decorationType,
        decoration_color: decorationColor,
        image_url: imageUrl,
        is_anonymous: isAnonymous,
        moderation_status: "visible",
        report_count: 0,
        created_at: now,
      } satisfies GlobalTreeRow;
    });

    const res = NextResponse.json(
      {
        contribution: mapGlobalTreeRow(createdRow, guest.id),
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
        {
          error:
            "That exact position on the tree was just claimed by another visitor. Please pick another open spot!",
        },
        { status: 409 },
      );
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      (error as { status?: number }).status === 409
    ) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "The position is unavailable." },
        { status: 409 },
      );
    }
    throw error;
  }
}
