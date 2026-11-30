import { expect, type Locator, type Page } from "@playwright/test";
import {
  SIBLING_SLOTS,
  SLOT_ORDER,
  slotPixels,
  stagePxForViewport,
  type SlotId,
} from "../app/p/pet-rock/slots";

export const VIEWPORTS = [
  { width: 320, height: 700, stage: 280 },
  { width: 375, height: 812, stage: 335 },
  { width: 390, height: 844, stage: 350 },
  { width: 1280, height: 800, stage: 720 },
] as const;

export type Box = { x: number; y: number; w: number; h: number };

export function boxesOverlap(a: Box, b: Box, eps = 0.5): boolean {
  return a.x + a.w > b.x + eps && b.x + b.w > a.x + eps && a.y + a.h > b.y + eps && b.y + b.h > a.y + eps;
}

export async function boxOf(el: Locator): Promise<Box> {
  const box = await el.boundingBox();
  if (!box) throw new Error("element has no bounding box");
  return { x: box.x, y: box.y, w: box.width, h: box.height };
}

export async function stageBox(page: Page): Promise<Box> {
  return boxOf(page.locator("[data-stage]"));
}

export async function openPetRock(page: Page, siblings: number, extra = "") {
  const q = new URLSearchParams({ fresh: "", siblings: String(siblings), dev: "" });
  // URLSearchParams turns bare flags into empty values; build manually for freshness.
  const url = `/p/pet-rock?fresh&siblings=${siblings}&dev${extra ? `&${extra}` : ""}`;
  void q;
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator("[data-stage]").waitFor({ state: "visible" });
  if (siblings > 0) {
    await page.locator("[data-sib-tap]").first().waitFor({ state: "visible" });
  }
  // Let layout settle (fonts / images).
  await page.waitForTimeout(400);
}

export type MeasuredSibling = {
  id: string;
  slotId: SlotId;
  feet: { x: number; y: number };
  sprite: Box;
  tap: Box;
  feetPct: { x: number; y: number };
};

/** Measure one sibling relative to the stage top-left. */
export async function measureSibling(page: Page, slotId: SlotId): Promise<MeasuredSibling> {
  const stage = await stageBox(page);
  const tapEl = page.locator(`[data-sib-tap][data-slot="${slotId}"]`);
  await expect(tapEl).toHaveCount(1);
  const tapAbs = await boxOf(tapEl);
  const spriteAbs = await boxOf(tapEl.locator("[data-sib-sprite]"));
  const feetPctX = Number(await tapEl.getAttribute("data-feet-x"));
  const feetPctY = Number(await tapEl.getAttribute("data-feet-y"));
  const id = (await tapEl.getAttribute("data-rock")) ?? "";
  return {
    id,
    slotId,
    feet: { x: tapAbs.x + tapAbs.w / 2 - stage.x, y: tapAbs.y + tapAbs.h - stage.y },
    sprite: { x: spriteAbs.x - stage.x, y: spriteAbs.y - stage.y, w: spriteAbs.w, h: spriteAbs.h },
    tap: { x: tapAbs.x - stage.x, y: tapAbs.y - stage.y, w: tapAbs.w, h: tapAbs.h },
    feetPct: { x: feetPctX, y: feetPctY },
  };
}

export async function measureAllSiblings(page: Page, count: 1 | 2 | 3): Promise<MeasuredSibling[]> {
  const slots = SLOT_ORDER[count];
  const out: MeasuredSibling[] = [];
  for (const id of slots) out.push(await measureSibling(page, id));
  return out;
}

export function expectWithin(actual: number, expected: number, tol = 1, label = "") {
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected} (tol ${tol})`).toBeLessThanOrEqual(tol);
}

export function assertMatchesPixelTable(m: MeasuredSibling, stagePx: number, tol = 1) {
  const expected = slotPixels(m.slotId, stagePx);
  expectWithin(m.feet.x, expected.feet.x, tol, `${m.slotId} feet.x`);
  expectWithin(m.feet.y, expected.feet.y, tol, `${m.slotId} feet.y`);
  expectWithin(m.sprite.x, expected.sprite.x, tol, `${m.slotId} sprite.x`);
  expectWithin(m.sprite.y, expected.sprite.y, tol, `${m.slotId} sprite.y`);
  expectWithin(m.sprite.w, expected.sprite.w, tol, `${m.slotId} sprite.w`);
  expectWithin(m.sprite.h, expected.sprite.h, tol, `${m.slotId} sprite.h`);
  expectWithin(m.tap.w, expected.tap.w, tol, `${m.slotId} tap.w`);
  expectWithin(m.tap.h, expected.tap.h, tol, `${m.slotId} tap.h`);
  expectWithin(m.tap.x, expected.tap.x, tol, `${m.slotId} tap.x`);
  expectWithin(m.tap.y, expected.tap.y, tol, `${m.slotId} tap.y`);
  expect(m.feetPct.x).toBe(SIBLING_SLOTS[m.slotId].x);
  expect(m.feetPct.y).toBe(SIBLING_SLOTS[m.slotId].y);
}

export { SIBLING_SLOTS, SLOT_ORDER, slotPixels, stagePxForViewport };
export type { SlotId };
