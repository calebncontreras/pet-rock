/**
 * AC-4: placement test — render 1–3 siblings at real stage widths 280/335/350/720.
 * Uses Playwright DOM boxes (not solver math). Fails on body overlap or off-stage rocks.
 * Includes a deliberately wrong-width case proving geometry actually changes with stage size.
 */
import { expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  assertMatchesPixelTable,
  boxesOverlap,
  boxOf,
  measureAllSiblings,
  openPetRock,
  slotPixels,
  stageBox,
  type Box,
} from "./helpers";

async function keepoutBox(page: import("@playwright/test").Page, name: string, stage: Box): Promise<Box> {
  const el = page.locator(`[data-keepout="${name}"]`);
  const b = await boxOf(el);
  return { x: b.x - stage.x, y: b.y - stage.y, w: b.w, h: b.h };
}

async function mainSpriteBox(page: import("@playwright/test").Page, stage: Box): Promise<Box> {
  const b = await boxOf(page.locator("[data-main-sprite]"));
  return { x: b.x - stage.x, y: b.y - stage.y, w: b.w, h: b.h };
}

function assertOnStage(body: Box, stagePx: number, label: string) {
  expect(body.x, `${label} left`).toBeGreaterThanOrEqual(-1);
  expect(body.y, `${label} top`).toBeGreaterThanOrEqual(-1);
  expect(body.x + body.w, `${label} right`).toBeLessThanOrEqual(stagePx + 1);
  expect(body.y + body.h, `${label} bottom`).toBeLessThanOrEqual(stagePx + 1);
}

test.describe("sibling slot placement (AC-4)", () => {
  for (const vp of VIEWPORTS) {
    for (const n of [1, 2, 3] as const) {
      test(`${n} sibling(s) at viewport ${vp.width} → stage ${vp.stage}px`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await openPetRock(page, n);

        const stage = await stageBox(page);
        // Width must actually drive geometry — no void-viewport loops.
        expect(Math.round(stage.w)).toBe(vp.stage);
        expect(Math.round(stage.h)).toBe(vp.stage);

        const sibs = await measureAllSiblings(page, n);
        expect(sibs).toHaveLength(n);

        const pebble = await mainSpriteBox(page, stage);
        const bed = await keepoutBox(page, "bed", stage);
        const dish = await keepoutBox(page, "dish", stage);
        const bridge = await keepoutBox(page, "bridge", stage);

        for (let i = 0; i < sibs.length; i++) {
          const s = sibs[i]!;
          assertMatchesPixelTable(s, vp.stage, 1);
          assertOnStage(s.sprite, vp.stage, `${s.slotId} sprite`);
          expect(s.tap.w, `${s.slotId} tap ≥44`).toBeGreaterThanOrEqual(44 - 0.5);
          expect(s.tap.h, `${s.slotId} tap ≥44`).toBeGreaterThanOrEqual(44 - 0.5);
          // Bridge rule: feet y > 48% so rocks paint in front of the bridge occluder.
          expect(s.feetPct.y, `${s.slotId} feet y > 48`).toBeGreaterThan(48);

          expect(boxesOverlap(s.sprite, pebble), `${s.slotId} vs Pebble`).toBe(false);
          expect(boxesOverlap(s.sprite, bed), `${s.slotId} vs bed`).toBe(false);
          expect(boxesOverlap(s.sprite, dish), `${s.slotId} vs dish`).toBe(false);
          expect(boxesOverlap(s.sprite, bridge), `${s.slotId} vs bridge`).toBe(false);

          for (let j = i + 1; j < sibs.length; j++) {
            expect(boxesOverlap(s.sprite, sibs[j]!.sprite), `${s.slotId} vs ${sibs[j]!.slotId}`).toBe(false);
          }
        }
      });
    }
  }

  test("deliberately wrong stage width: 280px render does not match 720px table", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openPetRock(page, 1);
    const stage = await stageBox(page);
    expect(Math.round(stage.w)).toBe(280);
    const [sib] = await measureAllSiblings(page, 1);
    const wrong = slotPixels("A", 720);
    // If a test voided the viewport and always used one stage size, this gap would collapse.
    expect(Math.abs(sib!.feet.x - wrong.feet.x)).toBeGreaterThan(50);
    expect(Math.abs(sib!.sprite.w - wrong.sprite.w)).toBeGreaterThan(20);
  });
});
