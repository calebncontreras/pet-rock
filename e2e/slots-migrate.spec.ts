import { expect, test } from "@playwright/test";
import { migrateSiblings } from "../app/p/pet-rock/game";

test("migrateSiblings assigns fill-order slots for legacy numeric slot saves", () => {
  const raw = [
    { id: 101, name: "Chip", hue: 10, saturate: 1, phase: "hatched", hatch: { warm: true, water: true, sun: true }, slot: 0, tricks: [], anim: "idle", animKey: 0, motion: null },
    { id: 102, name: "Pip", hue: 20, saturate: 1, phase: "hatched", hatch: { warm: true, water: true, sun: true }, slot: 2, tricks: [], anim: "idle", animKey: 0, motion: null, x: 42, y: 60 },
    { id: 103, name: "Dot", hue: 30, saturate: 1, phase: "hatched", hatch: { warm: true, water: true, sun: true }, slot: 1, tricks: [], anim: "idle", animKey: 0, motion: null },
  ];
  const migrated = migrateSiblings(raw);
  expect(migrated.map((s) => s.slotId)).toEqual(["A", "B", "C"]);
  expect(migrated.every((s) => !("slot" in s && (s as { slot?: number }).slot !== undefined))).toBe(true);
});

test("migrateSiblings keeps valid unique slotIds", () => {
  const raw = [
    { id: 101, name: "Chip", hue: 10, saturate: 1, phase: "hatched", hatch: { warm: true, water: true, sun: true }, slotId: "C", tricks: [], anim: "idle", animKey: 0, motion: null },
    { id: 102, name: "Pip", hue: 20, saturate: 1, phase: "hatched", hatch: { warm: true, water: true, sun: true }, slotId: "A", tricks: [], anim: "idle", animKey: 0, motion: null },
  ];
  const migrated = migrateSiblings(raw);
  expect(migrated.map((s) => s.slotId)).toEqual(["C", "A"]);
});
