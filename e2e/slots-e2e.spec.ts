/**
 * E2E: pixel tables, save/reload slot ids, hibernate curl, slot screenshots.
 */
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  VIEWPORTS,
  assertMatchesPixelTable,
  measureAllSiblings,
  openPetRock,
  stageBox,
} from "./helpers";

const ARTIFACTS = "/opt/cursor/artifacts";
const SAVE_KEY = "pet-rock-save-v3";

function ensureArtifacts() {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
}

test.describe("slot screenshots + pixel tables (AC-1, AC-2, AC-5)", () => {
  for (const vp of VIEWPORTS) {
    for (const n of [1, 2, 3] as const) {
      test(`slots-${n}sib-${vp.width} screenshot + measure`, async ({ page }) => {
        ensureArtifacts();
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await openPetRock(page, n);
        const stage = page.locator("[data-stage]");
        await expect(stage).toBeVisible();
        expect(Math.round((await stageBox(page)).w)).toBe(vp.stage);

        const sibs = await measureAllSiblings(page, n);
        for (const s of sibs) {
          assertMatchesPixelTable(s, vp.stage, 1);
          expect(s.tap.w).toBeGreaterThanOrEqual(43.5);
        }
        // Rock 102 (and all) fully on their slots for 3-sib case.
        if (n === 3) {
          expect(sibs.map((s) => s.slotId)).toEqual(["A", "B", "C"]);
          expect(sibs[1]!.id).toBe("102");
        }

        await stage.screenshot({ path: path.join(ARTIFACTS, `slots-${n}sib-${vp.width}.png`) });
      });
    }
  }
});

test.describe("save / reload slot ids (AC-3)", () => {
  test("3 siblings keep slot ids across reload", async ({ page }) => {
    ensureArtifacts();
    await page.setViewportSize({ width: 390, height: 844 });
    await openPetRock(page, 3);
    await page.waitForFunction((key) => !!window.localStorage.getItem(key), SAVE_KEY, { timeout: 5000 });
    // Debounced save writes 400ms after ready — give it a beat.
    await page.waitForTimeout(500);

    const before = await page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }, SAVE_KEY);
    expect(before).toBeTruthy();
    const beforeSlots = (before.siblings as Array<{ id: number; slotId: string }>).map((s) => ({
      id: s.id,
      slotId: s.slotId,
    }));
    expect(beforeSlots).toEqual([
      { id: 101, slotId: "A" },
      { id: 102, slotId: "B" },
      { id: 103, slotId: "C" },
    ]);
    fs.writeFileSync(path.join(ARTIFACTS, "save-before.json"), JSON.stringify(before, null, 2));

    // Reload without fresh — restore from localStorage.
    await page.goto("/p/pet-rock?dev", { waitUntil: "networkidle" });
    await page.locator("[data-sib-tap]").first().waitFor({ state: "visible" });
    await page.waitForTimeout(400);

    const after = await page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    }, SAVE_KEY);
    const afterSlots = (after.siblings as Array<{ id: number; slotId: string }>).map((s) => ({
      id: s.id,
      slotId: s.slotId,
    }));
    expect(afterSlots).toEqual(beforeSlots);
    fs.writeFileSync(path.join(ARTIFACTS, "save-after.json"), JSON.stringify(after, null, 2));

    const sibs = await measureAllSiblings(page, 3);
    expect(sibs.map((s) => s.slotId)).toEqual(["A", "B", "C"]);
    await page.locator("[data-stage]").screenshot({ path: path.join(ARTIFACTS, "reload-3sib-390.png") });
  });
});

test.describe("hibernate curl still shows (AC-5)", () => {
  test("hibernating curled body at 390", async ({ page }) => {
    ensureArtifacts();
    await page.setViewportSize({ width: 390, height: 844 });
    await openPetRock(page, 0, "hibernate");
    await page.locator("[data-rock=main]").waitFor({ state: "visible" });
    // Curled body class is applied when hibernating.
    const curled = page.locator(".pet-rock-curled-body");
    await expect(curled).toHaveCount(1);
    await page.locator("[data-stage]").screenshot({ path: path.join(ARTIFACTS, "hibernate-390.png") });
  });
});

test.describe("click path step screenshots", () => {
  test("01–03 sibling counts + 04 reload", async ({ page }) => {
    ensureArtifacts();
    await page.setViewportSize({ width: 390, height: 844 });

    await openPetRock(page, 1);
    await page.locator("[data-stage]").screenshot({ path: path.join(ARTIFACTS, "01-one-sibling-slot-a.png") });

    await openPetRock(page, 2);
    await page.locator("[data-stage]").screenshot({ path: path.join(ARTIFACTS, "02-two-siblings-a-b.png") });

    await openPetRock(page, 3);
    await page.locator("[data-stage]").screenshot({ path: path.join(ARTIFACTS, "03-three-siblings-a-b-c.png") });

    await page.goto("/p/pet-rock?dev", { waitUntil: "networkidle" });
    await page.locator("[data-sib-tap]").first().waitFor({ state: "visible" });
    await page.waitForTimeout(400);
    await page.locator("[data-stage]").screenshot({ path: path.join(ARTIFACTS, "04-reload-same-slots.png") });
  });
});
