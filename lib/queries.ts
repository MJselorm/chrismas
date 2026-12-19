import { getDb } from "./db";
import type {
  ApprovalStatus,
  DashboardDataDTO,
  DecorationType,
  MemoryTreeDTO,
  MemoryType,
  RecoveryLinkSummary,
  TreeBackgroundId,
  TreeMemoryDTO,
  TreePrivacy,
  TreeThemeId,
  WishCategory,
  WishDTO,
  WishStatus,
} from "./types";
import { toPublicGuestDTO, type GuestRow } from "./security";

export type WishRow = {
  id: number;
  owner_guest_id: string | null;
  name: string;
  is_anonymous: number;
  title: string;
  description: string;
  category: string;
  amount: number;
  location: string;
  image: string;
  progress: number;
  status: string;
  story: string;
  created_at: string;
};

export type TreeRow = {
  id: string;
  owner_guest_id: string | null;
  name: string;
  theme: string;
  background: string;
  personal_message: string;
  share_token: string;
  privacy: string;
  allow_contributions: number;
  require_approval: number;
  is_demo: number;
  created_at: string;
  updated_at: string;
  memory_count?: number;
  pending_count?: number;
};

export type TreeMemoryRow = {
  id: string;
  tree_id: string;
  contributor_guest_id: string | null;
  memory_type: string;
  display_name: string;
  message: string;
  image_url: string | null;
  decoration_type: string;
  decoration_color: string;
  pos_x: number;
  pos_y: number;
  is_anonymous: number;
  approval_status: string;
  created_at: string;
};

export function mapWishRow(
  row: WishRow,
  currentGuestId: string | null,
  savedWishIds: Set<number>,
): WishDTO {
  return {
    id: row.id,
    name: row.is_anonymous ? "Anonymous" : row.name,
    isAnonymous: Boolean(row.is_anonymous),
    title: row.title,
    description: row.description,
    category: row.category as WishCategory,
    amount: row.amount,
    location: row.location,
    image: row.image,
    progress: row.progress,
    status: row.status as WishStatus,
    story: row.story,
    createdAt: row.created_at,
    isSaved: savedWishIds.has(row.id),
    isOwner: Boolean(currentGuestId && row.owner_guest_id === currentGuestId),
  };
}

export function mapTreeRow(
  row: TreeRow,
  currentGuestId: string | null,
): MemoryTreeDTO {
  const isOwner = Boolean(
    currentGuestId && row.owner_guest_id && row.owner_guest_id === currentGuestId,
  );
  return {
    id: row.id,
    name: row.name,
    theme: row.theme as TreeThemeId,
    background: row.background as TreeBackgroundId,
    personalMessage: row.personal_message,
    shareToken: row.share_token,
    privacy: row.privacy as TreePrivacy,
    allowContributions: Boolean(row.allow_contributions),
    requireApproval: Boolean(row.require_approval),
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isOwner,
    memoryCount: Number(row.memory_count ?? 0),
    pendingCount: isOwner ? Number(row.pending_count ?? 0) : 0,
  };
}

export function mapMemoryRow(
  row: TreeMemoryRow,
  currentGuestId: string | null,
): TreeMemoryDTO {
  const isAnon = Boolean(row.is_anonymous);
  return {
    id: row.id,
    treeId: row.tree_id,
    memoryType: row.memory_type as MemoryType,
    displayName: isAnon ? "Anonymous friend" : row.display_name,
    message: row.message,
    imageUrl: row.image_url,
    decorationType: row.decoration_type as DecorationType,
    decorationColor: row.decoration_color,
    posX: row.pos_x,
    posY: row.pos_y,
    isAnonymous: isAnon,
    approvalStatus: row.approval_status as ApprovalStatus,
    createdAt: row.created_at,
    isOwnSubmission: Boolean(
      currentGuestId &&
        row.contributor_guest_id &&
        row.contributor_guest_id === currentGuestId,
    ),
  };
}

export function getSavedWishIdSet(guestId: string | null): Set<number> {
  if (!guestId) return new Set();
  const db = getDb();
  const rows = db
    .prepare("SELECT wish_id FROM saved_wishes WHERE guest_id = ?")
    .all(guestId) as Array<{ wish_id: number }>;
  return new Set(rows.map((r) => r.wish_id));
}

export function listRecoverySummaries(guestId: string): RecoveryLinkSummary[] {
  const db = getDb();
  const now = new Date().toISOString();
  const rows = db
    .prepare(`
      SELECT id, purpose, label, expires_at, created_at, used_at
      FROM guest_recovery_tokens
      WHERE guest_id = ? AND revoked_at IS NULL AND expires_at > ?
      ORDER BY created_at DESC
    `)
    .all(guestId, now) as Array<{
    id: string;
    purpose: "access_link" | "email_recovery";
    label: string;
    expires_at: string;
    created_at: string;
    used_at: string | null;
  }>;

  return rows.map((r) => ({
    id: r.id,
    purpose: r.purpose,
    label: r.label,
    expiresAt: r.expires_at,
    createdAt: r.created_at,
    usedAt: r.used_at,
  }));
}

export function buildDashboardData(guest: GuestRow): DashboardDataDTO {
  const db = getDb();
  const savedSet = getSavedWishIdSet(guest.id);

  // My Memory Trees
  const myTreeRows = db
    .prepare(`
      SELECT t.*,
        (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'approved') as memory_count,
        (SELECT COUNT(*) FROM tree_memories m WHERE m.tree_id = t.id AND m.approval_status = 'pending') as pending_count
      FROM memory_trees t
      WHERE t.owner_guest_id = ?
      ORDER BY t.updated_at DESC
    `)
    .all(guest.id) as TreeRow[];

  const myTrees = myTreeRows.map((row) => mapTreeRow(row, guest.id));

  // Memories I received (on trees I own)
  const receivedRows = db
    .prepare(`
      SELECT m.*, t.name as tree_name, t.share_token as tree_share_token
      FROM tree_memories m
      JOIN memory_trees t ON t.id = m.tree_id
      WHERE t.owner_guest_id = ? AND m.approval_status != 'rejected'
      ORDER BY
        CASE WHEN m.approval_status = 'pending' THEN 0 ELSE 1 END,
        m.created_at DESC
      LIMIT 40
    `)
    .all(guest.id) as Array<
    TreeMemoryRow & { tree_name: string; tree_share_token: string }
  >;

  const memoriesReceived = receivedRows.map((r) => ({
    ...mapMemoryRow(r, guest.id),
    treeName: r.tree_name,
    treeShareToken: r.tree_share_token,
  }));

  // Memories I contributed
  const contributedRows = db
    .prepare(`
      SELECT m.*, t.name as tree_name, t.share_token as tree_share_token
      FROM tree_memories m
      JOIN memory_trees t ON t.id = m.tree_id
      WHERE m.contributor_guest_id = ?
      ORDER BY m.created_at DESC
      LIMIT 40
    `)
    .all(guest.id) as Array<
    TreeMemoryRow & { tree_name: string; tree_share_token: string }
  >;

  const memoriesContributed = contributedRows.map((r) => ({
    ...mapMemoryRow(r, guest.id),
    treeName: r.tree_name,
    treeShareToken: r.tree_share_token,
  }));

  // Wishes submitted by guest
  const submittedWishRows = db
    .prepare(`
      SELECT * FROM wishes
      WHERE owner_guest_id = ?
      ORDER BY created_at DESC
    `)
    .all(guest.id) as WishRow[];

  const wishesSubmitted = submittedWishRows.map((r) =>
    mapWishRow(r, guest.id, savedSet),
  );

  // Contributions made by guest
  const contributionRows = db
    .prepare(`
      SELECT c.id, c.wish_id, c.amount, c.created_at,
             w.title as wish_title, w.name as wish_name, w.location as wish_location, w.status as wish_status, w.is_anonymous as wish_is_anon
      FROM wish_contributions c
      JOIN wishes w ON w.id = c.wish_id
      WHERE c.contributor_guest_id = ?
      ORDER BY c.created_at DESC
    `)
    .all(guest.id) as Array<{
    id: string;
    wish_id: number;
    amount: number;
    created_at: string;
    wish_title: string;
    wish_name: string;
    wish_location: string;
    wish_status: string;
    wish_is_anon: number;
  }>;

  const wishContributions = contributionRows.map((c) => ({
    id: c.id,
    wishId: c.wish_id,
    wishTitle: c.wish_title,
    wishName: c.wish_is_anon ? "Anonymous" : c.wish_name,
    wishLocation: c.wish_location,
    wishStatus: c.wish_status as WishStatus,
    amount: c.amount,
    createdAt: c.created_at,
  }));

  // Saved wishes
  const savedWishRows = db
    .prepare(`
      SELECT w.*
      FROM saved_wishes sw
      JOIN wishes w ON w.id = sw.wish_id
      WHERE sw.guest_id = ?
      ORDER BY sw.created_at DESC
    `)
    .all(guest.id) as WishRow[];

  const savedWishes = savedWishRows.map((r) => mapWishRow(r, guest.id, savedSet));

  // Volunteer activities
  const volunteerRows = db
    .prepare(`
      SELECT id, title, description, hours, status, created_at
      FROM volunteer_activities
      WHERE guest_id = ?
      ORDER BY created_at DESC
    `)
    .all(guest.id) as Array<{
    id: string;
    title: string;
    description: string;
    hours: number;
    status: string;
    created_at: string;
  }>;

  const volunteerActivities = volunteerRows.map((v) => ({
    id: v.id,
    title: v.title,
    description: v.description,
    hours: v.hours,
    status: v.status,
    createdAt: v.created_at,
  }));

  const uniqueWishesHelped = new Set(contributionRows.map((c) => c.wish_id)).size;
  const amountContributed = contributionRows.reduce((sum, c) => sum + c.amount, 0);
  const volunteerHours = volunteerRows.reduce((sum, v) => sum + Number(v.hours), 0);
  const pendingApprovals = myTrees.reduce((sum, t) => sum + t.pendingCount, 0);
  const totalReceivedRow = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM tree_memories m
      JOIN memory_trees t ON t.id = m.tree_id
      WHERE t.owner_guest_id = ? AND m.approval_status != 'rejected'
    `)
    .get(guest.id) as { count: number };

  return {
    guest: toPublicGuestDTO(guest),
    stats: {
      wishesHelped: uniqueWishesHelped,
      amountContributed,
      wishesSubmitted: wishesSubmitted.length,
      volunteerHours,
      treesCreated: myTrees.length,
      memoriesReceived: totalReceivedRow.count,
      memoriesContributed: memoriesContributed.length,
      pendingApprovals,
    },
    myTrees,
    memoriesReceived,
    memoriesContributed,
    wishesSubmitted,
    wishContributions,
    savedWishes,
    volunteerActivities,
    recoveryLinks: listRecoverySummaries(guest.id),
  };
}
