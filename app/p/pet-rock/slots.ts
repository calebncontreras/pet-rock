/**
 * Named sibling home slots (Slice 02). Feet are stage % — x = horizontal center, y = base.
 * Same percentages at every width; pixel tables fall out of stage size × formulas.
 */

export type SlotId = "A" | "B" | "C";

export type Pt = { x: number; y: number };

/** Signed-off slot map (stage %). */
export const SIBLING_SLOTS: Record<SlotId, Pt> = {
  A: { x: 49, y: 71 },
  B: { x: 38, y: 68 },
  C: { x: 43, y: 55 },
};

/** Pebble home — reference only; unchanged from PR #1. */
export const PEBBLE_HOME: Pt = { x: 63.5, y: 68 };

/** Fill order by hatched sibling count: 1→A, 2→A+B, 3→A+B+C. */
export const SLOT_ORDER: Record<1 | 2 | 3, SlotId[]> = {
  1: ["A"],
  2: ["A", "B"],
  3: ["A", "B", "C"],
};

export const ALL_SLOT_IDS: SlotId[] = ["A", "B", "C"];

export const isSlotId = (v: unknown): v is SlotId => v === "A" || v === "B" || v === "C";

/** Index 0/1/2 for park / bed / dormant-pebble preference arrays. */
export const slotIndex = (id: SlotId): number => ALL_SLOT_IDS.indexOf(id);

/** Next free slot in A→B→C order. */
export function nextFreeSlot(used: Iterable<SlotId>): SlotId {
  const taken = new Set(used);
  return ALL_SLOT_IDS.find((id) => !taken.has(id)) ?? "A";
}

/**
 * Assign slots by fill order for a sibling list (migration and fresh hatches).
 * Ignores any prior pixel / percent / numeric slot fields.
 */
export function slotsByFillOrder(count: number): SlotId[] {
  const n = Math.max(0, Math.min(3, count)) as 0 | 1 | 2 | 3;
  if (n === 0) return [];
  return SLOT_ORDER[n];
}

/** Depth scale — matches PR #1 terrarium.tsx. */
export const depth = (y: number) => Math.max(0.66, Math.min(1.08, 1 + (y - 68) * 0.0085));

export const ROCK_RATIO = 1.23;
/** Sibling visual width as % of stage before depth. */
export const SIB_W = 7.8;
/** Tap target floor as % of stage (44px on a 280px stage). */
export const MIN_HIT = 15.8;

export function siblingVisualSize(y: number): { w: number; h: number } {
  const w = SIB_W * depth(y);
  return { w, h: w * ROCK_RATIO };
}

export function siblingTapSize(stagePx: number): number {
  return Math.max((MIN_HIT / 100) * stagePx, 44);
}

/** Stage edge length for the signed-off viewports (page padding 20 below sm, 32 at 1280). */
export function stagePxForViewport(viewport: number): number {
  if (viewport >= 1280) return 720;
  const pad = viewport >= 640 ? 32 : 20;
  return Math.min(720, Math.max(280, viewport - pad * 2));
}

export type SlotPixelBox = {
  feet: Pt;
  sprite: { x: number; y: number; w: number; h: number };
  tap: { x: number; y: number; w: number; h: number };
};

/** Pixel boxes relative to stage top-left for a slot at a given stage size. */
export function slotPixels(id: SlotId, stagePx: number): SlotPixelBox {
  const feetPct = SIBLING_SLOTS[id];
  const feet = { x: (feetPct.x / 100) * stagePx, y: (feetPct.y / 100) * stagePx };
  const { w, h } = siblingVisualSize(feetPct.y);
  const sw = (w / 100) * stagePx;
  const sh = (h / 100) * stagePx;
  const tap = siblingTapSize(stagePx);
  return {
    feet,
    sprite: { x: feet.x - sw / 2, y: feet.y - sh, w: sw, h: sh },
    tap: { x: feet.x - tap / 2, y: feet.y - tap, w: tap, h: tap },
  };
}

/** Signed-off stage sizes used in the pixel tables. */
export const STAGE_SIZES = [280, 335, 350, 720] as const;
