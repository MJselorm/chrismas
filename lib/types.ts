export type WishCategory =
  | "Food"
  | "Clothing"
  | "School supplies"
  | "Gifts"
  | "Experiences"
  | "Other";

export type WishStatus =
  | "Pending review"
  | "Approved"
  | "Partially fulfilled"
  | "Fulfilled";

export type WishDTO = {
  id: number;
  name: string;
  isAnonymous: boolean;
  title: string;
  description: string;
  category: WishCategory;
  amount: number;
  location: string;
  image: string;
  progress: number;
  status: WishStatus;
  story: string;
  createdAt: string;
  isSaved: boolean;
  isOwner: boolean;
};

export type GlobalModerationStatus =
  | "pending"
  | "visible"
  | "flagged"
  | "hidden"
  | "removed";

export type GlobalTreeContributionDTO = {
  id: string;
  slotIndex: number;
  posX: number;
  posY: number;
  displayName: string;
  message: string;
  memoryType: MemoryType;
  decorationType: DecorationType;
  decorationColor: string;
  imageUrl: string | null;
  isAnonymous: boolean;
  moderationStatus: GlobalModerationStatus;
  reportCount: number;
  createdAt: string;
  isOwnSubmission: boolean;
};

export type GlobalTreeReportDTO = {
  id: string;
  contributionId: string;
  reason: string;
  details: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
  contributionMessage: string;
  contributionDisplayName: string;
};

export type TreeThemeId =
  | "traditional"
  | "golden"
  | "winter"
  | "colorful"
  | "minimalist";

export type TreeBackgroundId =
  | "midnight-pine"
  | "warm-hearth"
  | "snowy-twilight"
  | "cream-parchment"
  | "starlit-forest";

export type TreePrivacy = "public" | "unlisted" | "private";

export type DecorationType =
  | "ornament"
  | "light"
  | "star"
  | "bell"
  | "snowflake"
  | "gift"
  | "ribbon";

export type MemoryType =
  | "wish"
  | "message"
  | "memory"
  | "photo"
  | "appreciation"
  | "resolution";

export type ApprovalStatus = "approved" | "pending" | "rejected";

export type TreeMemoryDTO = {
  id: string;
  treeId: string;
  memoryType: MemoryType;
  displayName: string;
  message: string;
  imageUrl: string | null;
  decorationType: DecorationType;
  decorationColor: string;
  posX: number;
  posY: number;
  isAnonymous: boolean;
  approvalStatus: ApprovalStatus;
  createdAt: string;
  isOwnSubmission: boolean;
};

export type MemoryTreeDTO = {
  id: string;
  name: string;
  theme: TreeThemeId;
  background: TreeBackgroundId;
  personalMessage: string;
  shareToken: string;
  privacy: TreePrivacy;
  allowContributions: boolean;
  requireApproval: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  isOwner: boolean;
  memoryCount: number;
  pendingCount: number;
};

export type GuestProfilePublicDTO = {
  displayName: string;
  email: string;
  phone: string;
  hasProfileInfo: boolean;
  isReturningVisitor: boolean;
  visitCount: number;
  createdAt: string;
  lastSeenAt: string;
};

export type RecoveryLinkSummary = {
  id: string;
  purpose: "access_link" | "email_recovery";
  label: string;
  expiresAt: string;
  createdAt: string;
  usedAt: string | null;
};

export type DashboardDataDTO = {
  guest: GuestProfilePublicDTO;
  stats: {
    wishesHelped: number;
    amountContributed: number;
    wishesSubmitted: number;
    volunteerHours: number;
    treesCreated: number;
    memoriesReceived: number;
    memoriesContributed: number;
    pendingApprovals: number;
  };
  myTrees: MemoryTreeDTO[];
  memoriesReceived: Array<TreeMemoryDTO & { treeName: string; treeShareToken: string }>;
  memoriesContributed: Array<TreeMemoryDTO & { treeName: string; treeShareToken: string }>;
  wishesSubmitted: WishDTO[];
  wishContributions: Array<{
    id: string;
    wishId: number;
    wishTitle: string;
    wishName: string;
    wishLocation: string;
    wishStatus: WishStatus;
    amount: number;
    createdAt: string;
  }>;
  savedWishes: WishDTO[];
  volunteerActivities: Array<{
    id: string;
    title: string;
    description: string;
    hours: number;
    status: string;
    createdAt: string;
  }>;
  recoveryLinks: RecoveryLinkSummary[];
};

export const TREE_THEMES: Array<{
  id: TreeThemeId;
  name: string;
  subtitle: string;
  foliageTop: string;
  foliageMid: string;
  foliageBottom: string;
  foliageStroke: string;
  trunk: string;
  star: string;
  starGlow: string;
  garland: string;
  lights: string[];
  accentSwatches: string[];
}> = [
  {
    id: "traditional",
    name: "Traditional Christmas",
    subtitle: "Deep evergreen, berry red & antique gold",
    foliageTop: "#245440",
    foliageMid: "#194333",
    foliageBottom: "#123125",
    foliageStroke: "#2f6b51",
    trunk: "#5c3b28",
    star: "#e4be6c",
    starGlow: "rgba(228,190,108,0.65)",
    garland: "#c79e54",
    lights: ["#ffe6a3", "#d45353", "#f8c96b", "#fff2d0"],
    accentSwatches: ["#b13e42", "#d1a758", "#2d6a4f", "#f3e3c3", "#8c2d38"],
  },
  {
    id: "golden",
    name: "Golden Christmas",
    subtitle: "Champagne glow, warm brass & ivory",
    foliageTop: "#36503b",
    foliageMid: "#273d2c",
    foliageBottom: "#1c2d20",
    foliageStroke: "#9f8750",
    trunk: "#594127",
    star: "#f4d786",
    starGlow: "rgba(244,215,134,0.8)",
    garland: "#e7c97f",
    lights: ["#fff1bd", "#f3cc6b", "#ffe5a1", "#ffffff"],
    accentSwatches: ["#d8b15b", "#f4de9d", "#a67c37", "#fff5da", "#6e5128"],
  },
  {
    id: "winter",
    name: "Winter Wonderland",
    subtitle: "Frosted spruce, silver ice & soft blue",
    foliageTop: "#4f7276",
    foliageMid: "#395a60",
    foliageBottom: "#28434a",
    foliageStroke: "#cde1e4",
    trunk: "#4b4f56",
    star: "#e3f2f6",
    starGlow: "rgba(205,235,245,0.8)",
    garland: "#d3e5ea",
    lights: ["#ffffff", "#bfe6f2", "#d9f0ff", "#e8eef5"],
    accentSwatches: ["#7ca8bd", "#d9ebf2", "#476c84", "#c0ced8", "#ffffff"],
  },
  {
    id: "colorful",
    name: "Colorful Christmas",
    subtitle: "Playful jewel tones & cheerful twinkle",
    foliageTop: "#246148",
    foliageMid: "#1b4f3a",
    foliageBottom: "#143c2c",
    foliageStroke: "#317a5c",
    trunk: "#613f2b",
    star: "#ffd15c",
    starGlow: "rgba(255,209,92,0.75)",
    garland: "#f28e88",
    lights: ["#ff6b6b", "#ffd166", "#4ecdc4", "#ff9f1c", "#c792ea"],
    accentSwatches: ["#d64550", "#2a9d8f", "#e9c46a", "#7f5af0", "#f48c06"],
  },
  {
    id: "minimalist",
    name: "Minimalist Christmas",
    subtitle: "Quiet sage, linen ivory & brushed brass",
    foliageTop: "#627866",
    foliageMid: "#4d6451",
    foliageBottom: "#3a4f3f",
    foliageStroke: "#8fa291",
    trunk: "#7c6551",
    star: "#d6be8f",
    starGlow: "rgba(214,190,143,0.55)",
    garland: "#dfd6c4",
    lights: ["#fff6df", "#ede0c0", "#f9f1de", "#e7d2a6"],
    accentSwatches: ["#c9b086", "#e8e2d5", "#8a9a86", "#b28d73", "#566357"],
  },
];

export const TREE_BACKGROUNDS: Array<{
  id: TreeBackgroundId;
  name: string;
  description: string;
  cssBackground: string;
  textColor: "light" | "dark";
  snowColor: string;
}> = [
  {
    id: "midnight-pine",
    name: "Midnight Pine",
    description: "Deep velvet forest night",
    cssBackground:
      "radial-gradient(ellipse at 50% 25%, #23493c 0%, #122a22 58%, #0b1b16 100%)",
    textColor: "light",
    snowColor: "rgba(255, 250, 238, 0.78)",
  },
  {
    id: "warm-hearth",
    name: "Warm Hearth",
    description: "Candlelit burgundy & pine shadow",
    cssBackground:
      "radial-gradient(ellipse at 50% 28%, #5b312f 0%, #341f1e 56%, #1f1414 100%)",
    textColor: "light",
    snowColor: "rgba(255, 236, 200, 0.72)",
  },
  {
    id: "snowy-twilight",
    name: "Snowy Twilight",
    description: "Crisp winter slate & moon glow",
    cssBackground:
      "radial-gradient(ellipse at 50% 20%, #3c5868 0%, #1f3240 58%, #13202b 100%)",
    textColor: "light",
    snowColor: "rgba(240, 249, 255, 0.88)",
  },
  {
    id: "cream-parchment",
    name: "Cream Parchment",
    description: "Soft editorial linen daylight",
    cssBackground:
      "radial-gradient(ellipse at 50% 22%, #fffdf8 0%, #f1ecdf 65%, #e5dece 100%)",
    textColor: "dark",
    snowColor: "rgba(199, 162, 99, 0.45)",
  },
  {
    id: "starlit-forest",
    name: "Starlit Forest",
    description: "Rich dusk indigo & evergreen",
    cssBackground:
      "radial-gradient(ellipse at 50% 18%, #2e3b55 0%, #182235 60%, #0f1522 100%)",
    textColor: "light",
    snowColor: "rgba(245, 247, 255, 0.82)",
  },
];

export const DECORATION_OPTIONS: Array<{
  id: DecorationType;
  label: string;
  description: string;
}> = [
  { id: "ornament", label: "Ornament", description: "Classic glass bauble" },
  { id: "light", label: "Glowing light", description: "Warm twinkling bulb" },
  { id: "star", label: "Star", description: "Bright hanging star" },
  { id: "bell", label: "Bell", description: "Festive golden bell" },
  { id: "snowflake", label: "Snowflake", description: "Delicate winter crystal" },
  { id: "gift", label: "Gift box", description: "Wrapped under the tree" },
  { id: "ribbon", label: "Ribbon", description: "Tied velvet bow" },
];

export const MEMORY_TYPES: Array<{
  id: MemoryType;
  label: string;
}> = [
  { id: "wish", label: "Christmas wish" },
  { id: "message", label: "Personal message" },
  { id: "memory", label: "Family memory" },
  { id: "photo", label: "Photograph" },
  { id: "appreciation", label: "Appreciation message" },
  { id: "resolution", label: "New Year resolution" },
];

export const WISH_CATEGORIES: WishCategory[] = [
  "Food",
  "Clothing",
  "School supplies",
  "Gifts",
  "Experiences",
  "Other",
];

export function getThemeConfig(id: string) {
  return TREE_THEMES.find((t) => t.id === id) ?? TREE_THEMES[0];
}

export function getBackgroundConfig(id: string) {
  return TREE_BACKGROUNDS.find((b) => b.id === id) ?? TREE_BACKGROUNDS[0];
}

export function getMemoryTypeLabel(id: string) {
  return MEMORY_TYPES.find((m) => m.id === id)?.label ?? "Memory";
}

export function getDecorationLabel(id: string) {
  return DECORATION_OPTIONS.find((d) => d.id === id)?.label ?? "Ornament";
}

/**
 * Deterministic ornament slot coordinates inside the tree SVG viewBox (0..100 x 0..100).
 * Keeps decorations inside the tapered pine silhouette or nestled near the base for gifts.
 */
export function pickOrnamentPosition(
  decorationType: DecorationType,
  seedIndex: number,
): { x: number; y: number } {
  if (decorationType === "gift") {
    const giftSlots = [
      { x: 24, y: 89 },
      { x: 35, y: 92 },
      { x: 64, y: 92 },
      { x: 75, y: 89 },
      { x: 18, y: 92 },
      { x: 82, y: 92 },
      { x: 43, y: 93 },
      { x: 56, y: 93 },
    ];
    return giftSlots[seedIndex % giftSlots.length];
  }

  // Spread across pyramid tiers from y=22 (top) to y=78 (bottom)
  const treeSlots = [
    { x: 50, y: 24 },
    { x: 41, y: 34 },
    { x: 59, y: 35 },
    { x: 49, y: 42 },
    { x: 34, y: 48 },
    { x: 65, y: 49 },
    { x: 43, y: 55 },
    { x: 57, y: 57 },
    { x: 29, y: 63 },
    { x: 71, y: 64 },
    { x: 49, y: 67 },
    { x: 37, y: 71 },
    { x: 62, y: 72 },
    { x: 24, y: 76 },
    { x: 76, y: 77 },
    { x: 44, y: 78 },
    { x: 55, y: 78 },
    { x: 33, y: 56 },
    { x: 66, y: 58 },
    { x: 46, y: 31 },
    { x: 54, y: 48 },
    { x: 39, y: 63 },
    { x: 61, y: 64 },
    { x: 50, y: 73 },
  ];

  const slot = treeSlots[seedIndex % treeSlots.length];
  const cycle = Math.floor(seedIndex / treeSlots.length);
  if (cycle === 0) return slot;

  // Small deterministic offset so overflow ornaments stay distinct
  const jitterX = ((cycle * 7 + seedIndex * 3) % 7) - 3;
  const jitterY = ((cycle * 5 + seedIndex * 2) % 5) - 2;
  return {
    x: Math.max(22, Math.min(78, slot.x + jitterX)),
    y: Math.max(22, Math.min(79, slot.y + jitterY)),
  };
}
