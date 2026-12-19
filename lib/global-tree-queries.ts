import type {
  DecorationType,
  GlobalModerationStatus,
  GlobalTreeContributionDTO,
  MemoryType,
} from "./types";

export type GlobalTreeRow = {
  id: string;
  contributor_guest_id: string | null;
  slot_index: number;
  pos_x: number;
  pos_y: number;
  display_name: string;
  message: string;
  memory_type: string;
  decoration_type: string;
  decoration_color: string;
  image_url: string | null;
  is_anonymous: boolean;
  moderation_status: string;
  report_count: number;
  created_at: string;
};

export function mapGlobalTreeRow(
  row: GlobalTreeRow,
  currentGuestId: string | null,
): GlobalTreeContributionDTO {
  const isAnon = Boolean(row.is_anonymous);
  return {
    id: row.id,
    slotIndex: Number(row.slot_index),
    posX: Number(row.pos_x),
    posY: Number(row.pos_y),
    displayName: isAnon ? "Anonymous friend" : row.display_name,
    message: row.message,
    memoryType: row.memory_type as MemoryType,
    decorationType: row.decoration_type as DecorationType,
    decorationColor: row.decoration_color,
    imageUrl: row.image_url,
    isAnonymous: isAnon,
    moderationStatus: row.moderation_status as GlobalModerationStatus,
    reportCount: Number(row.report_count ?? 0),
    createdAt: row.created_at,
    isOwnSubmission: Boolean(
      currentGuestId &&
        row.contributor_guest_id &&
        row.contributor_guest_id === currentGuestId,
    ),
  };
}
