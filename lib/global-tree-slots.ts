import type { DecorationType } from "./types";

export type TreeSlot = {
  index: number;
  x: number;
  y: number;
  kind: "tree" | "gift";
  tier: number;
};

/**
 * Generates 240+ deterministic, non-overlapping decoration slots inside the
 * Global Christmas Tree SVG coordinate space (0..100 x 0..100).
 *
 * Tree canopy rows span y=16..79 across a graceful pine silhouette, plus
 * 28 gift-box slots nestled around the base (y=86..94).
 */
function buildGlobalTreeSlots(): TreeSlot[] {
  const slots: TreeSlot[] = [];
  let index = 0;

  // Row definitions: y coordinate, horizontal span half-width, number of slots, tier label
  const canopyRows: Array<{
    y: number;
    halfWidth: number;
    count: number;
    tier: number;
  }> = [
    { y: 18, halfWidth: 3.5, count: 2, tier: 1 },
    { y: 22.5, halfWidth: 6.5, count: 4, tier: 1 },
    { y: 27, halfWidth: 9.5, count: 6, tier: 1 },
    { y: 31.5, halfWidth: 12.2, count: 8, tier: 2 },
    { y: 36, halfWidth: 14.8, count: 10, tier: 2 },
    { y: 40.5, halfWidth: 17.5, count: 12, tier: 2 },
    { y: 45, halfWidth: 20.0, count: 14, tier: 3 },
    { y: 49.5, halfWidth: 22.4, count: 15, tier: 3 },
    { y: 54, halfWidth: 24.8, count: 17, tier: 3 },
    { y: 58.5, halfWidth: 27.2, count: 19, tier: 4 },
    { y: 63, halfWidth: 29.5, count: 20, tier: 4 },
    { y: 67.5, halfWidth: 31.8, count: 22, tier: 4 },
    { y: 72, halfWidth: 34.0, count: 23, tier: 5 },
    { y: 76.5, halfWidth: 35.8, count: 25, tier: 5 },
    { y: 80.5, halfWidth: 34.5, count: 21, tier: 5 },
  ];

  for (let r = 0; r < canopyRows.length; r++) {
    const row = canopyRows[r];
    for (let c = 0; c < row.count; c++) {
      const t = row.count === 1 ? 0.5 : c / (row.count - 1);
      // Slight organic stagger so rows feel naturally hand-decorated
      const x = 50 - row.halfWidth + t * row.halfWidth * 2;
      const yWave = ((c + r) % 3 - 1) * 0.55;
      slots.push({
        index: index++,
        x: Number(x.toFixed(2)),
        y: Number((row.y + yWave).toFixed(2)),
        kind: "tree",
        tier: row.tier,
      });
    }
  }

  // Gift-box base rows nestled under the bottom boughs
  const giftRows: Array<{ y: number; xs: number[] }> = [
    {
      y: 88.2,
      xs: [16, 22, 28, 34, 40, 46, 54, 60, 66, 72, 78, 84],
    },
    {
      y: 92.6,
      xs: [13, 19, 25, 31, 37, 43, 50, 57, 63, 69, 75, 81, 87],
    },
  ];

  for (const row of giftRows) {
    for (const x of row.xs) {
      slots.push({
        index: index++,
        x,
        y: row.y,
        kind: "gift",
        tier: 6,
      });
    }
  }

  return slots;
}

export const GLOBAL_TREE_SLOTS: TreeSlot[] = buildGlobalTreeSlots();
export const GLOBAL_TREE_SLOT_MAP: Map<number, TreeSlot> = new Map(
  GLOBAL_TREE_SLOTS.map((s) => [s.index, s]),
);
export const TOTAL_GLOBAL_SLOTS = GLOBAL_TREE_SLOTS.length;

export function getGlobalSlot(slotIndex: number): TreeSlot | undefined {
  return GLOBAL_TREE_SLOT_MAP.get(slotIndex);
}

/**
 * Picks a visually balanced available slot matching the requested decoration kind.
 * Uses golden-ratio stepping across free slots so contributions spread attractively
 * across the entire tree instead of bunching in one corner.
 */
export function pickAvailableGlobalSlot(
  occupiedIndices: Set<number>,
  decorationType: DecorationType,
): TreeSlot | null {
  const preferredKind = decorationType === "gift" ? "gift" : "tree";
  const preferredFree = GLOBAL_TREE_SLOTS.filter(
    (s) => s.kind === preferredKind && !occupiedIndices.has(s.index),
  );
  const pool =
    preferredFree.length > 0
      ? preferredFree
      : GLOBAL_TREE_SLOTS.filter((s) => !occupiedIndices.has(s.index));

  if (pool.length === 0) return null;

  const stride = Math.max(1, Math.floor(pool.length * 0.6180339887));
  const pickIdx = (occupiedIndices.size * stride) % pool.length;
  return pool[pickIdx];
}
