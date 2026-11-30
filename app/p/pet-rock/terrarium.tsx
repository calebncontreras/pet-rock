"use client";

import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import Image from "next/image";
import { FoodArt, GiftArt, HatBoxArt, HeartArt, OutfitIcon, PouchArt, SparkleArt } from "./art";
import { RockFigure } from "./rock";
import {
  NEED_AT,
  OUTFITS,
  ROCK_NAME,
  SCRATCH_RUB,
  SCRATCH_TAP,
  dayPart,
  growthStage,
  mainSprite,
  outfitKey,
  type Action,
  type CushionSpot,
  type OutfitId,
  type RockFacing,
  type RockId,
  type RockSpot,
  type Sibling,
  type State,
} from "./game";
import { SIBLING_SLOTS, slotIndex } from "./slots";

/**
 * The stage is the square tilt45 painting, so positions are % of the painting: x is the horizontal center,
 * y is where the feet (or base) touch the floor. Pebble and siblings stay inside FLOOR.
 */
type Pt = { x: number; y: number };
const FLOOR = { cx: 52, cy: 51, rx: 31, ry: 21.5 };
const inFloor = (p: Pt) => ((p.x - FLOOR.cx) / FLOOR.rx) ** 2 + ((p.y - FLOOR.cy) / FLOOR.ry) ** 2 <= 1;
/** Depth scale: things toward the back of the bowl (smaller y) paint smaller. 1 at Pebble's home row. */
const depth = (y: number) => Math.max(0.66, Math.min(1.08, 1 + (y - 68) * 0.0085));

const SPOTS: Record<RockSpot, Pt> = {
  home: { x: 63.5, y: 68 },
  partway: { x: 48, y: 50 },
  bed: { x: 35.5, y: 37 },
  water: { x: 46, y: 68 },
  food: { x: 48, y: 71 },
  gift: { x: 54, y: 70 },
  /**
   * Away-return wave: clear mid-moss so the whole body and stubby arm read above the
   * front-moss occluder and below the compact away toast (clear at 320–1280 with MAIN_W).
   */
  front: { x: 64, y: 63 },
  wanderA: { x: 66, y: 46 },
  wanderB: { x: 42, y: 46 },
};
/** Painted bed (baked into the backdrop); the hit box sits inside its rim. */
const BED_HIT = { l: 25.5, t: 21, r: 45.5, b: 39.5 };
const BED_FRONT = { l: 24.51, t: 31.84, r: 46.29, b: 40.04 };
/** Water dish sprite box, painted out of the backdrop so it can be lifted and poured. */
const DISH_BOX = { l: 15.43, t: 53.71, r: 29.79, b: 66.5 };
const DISH: Pt = { x: (DISH_BOX.l + DISH_BOX.r) / 2, y: DISH_BOX.b };
/** The dish's 48px minimum on a 280px stage (320px phones), for keeping siblings clear of it. */
const DISH_KEEP_OUT = { l: DISH.x - 9.6, r: DISH.x + 9.6, t: DISH.y - 18, b: DISH.y };
/** Snacks land in the painted food bowl. */
const FOOD_DROP: Pt = { x: 31.3, y: 71.5 };
const SIBLING_BED: Pt[] = [
  { x: 26, y: 42 },
  { x: 46, y: 42 },
  { x: 36, y: 45 },
];
/** Outside the glass, on the table: snacks bottom right, pouch bottom left, hat box top right. */
const SNACKS: Pt[] = [
  { x: 91.4, y: 81.4 },
  { x: 91.4, y: 99 },
  { x: 74, y: 99 },
];
const POUCH: Pt = { x: 7.4, y: 99 };
const HATBOX: Pt = { x: 91, y: 15 };
const WINDOW = { l: 3, t: 0, w: 25, h: 15 };
const CUSHION: Record<CushionSpot, Pt & { rotate?: number }> = {
  start: { x: 46, y: 44 },
  target: { x: 64, y: 34 },
  wall: { x: 81, y: 47, rotate: 20 },
  flipped: { x: 46, y: 44, rotate: 180 },
  middle: { x: 52, y: 57 },
};

/** Hit-box sizes in cqmin (min px where the element has one); rock height is width × 1.23. */
const ROCK_RATIO = 1.23;
/** Rock hit boxes hug the body: the sprite's transparent corners overflow the box and don't take taps. */
const HIT_W = 0.8;
const HIT_H = 0.9;
/** ~57% of the old 29cqmin so he reads as a little pebble in a big bowl. */
const MAIN_W = 16.5;
/**
 * Sibling sprite width (~47% of Pebble). Hit boxes still clamp to MIN_HIT / 44px, but the
 * painted rock inside stays visibly smaller than his.
 */
const SIB_W = 7.8;
/** 44px on a 280px stage — hit boxes never shrink below this. */
const MIN_HIT = 15.8;
const SIB_NUDGES: Pt[] = Array.from({ length: 41 }, (_, i) => (i - 20) * 2)
  .flatMap((dx) => [0, -3, 3, -6, 6, -9, 9, -12, -15, -18, -24, -30].map((dy) => ({ x: dx, y: dy })))
  .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));

/** Preferred keepsake feet along the back-right moss, clear of the bed. */
const KEEPSAKE_PREF: Pt[] = [
  { x: 62, y: 27 },
  { x: 68, y: 28.5 },
  { x: 74, y: 31 },
  { x: 58, y: 33 },
  { x: 70, y: 35 },
];
/** Preferred dormant-pebble feet inside the floor, clear of home/bed/dish. */
const PEBBLE_PREF: Pt[] = [
  { x: 58, y: 42 },
  { x: 74, y: 54 },
  { x: 44, y: 46 },
];
/** Occlusion layers cut from the painting; y is the depth sort key (feet row). */
const OCCLUDERS: { src: string; y: number; z?: number }[] = [
  { src: "/pet-rock/room-occlude-fern-left.png", y: 38 },
  { src: "/pet-rock/room-occlude-bridge.png", y: 48 },
  { src: "/pet-rock/room-occlude-fern-right.png", y: 50 },
  { src: "/pet-rock/room-occlude-moss.png", y: 78 },
  { src: "/pet-rock/room-occlude-glass.png", y: 90 },
];
/** Soft moss tufts that sway when a rock walks past (stage %). */
const MOSS_TUFTS: Pt[] = [
  { x: 42, y: 62 },
  { x: 58, y: 66 },
  { x: 70, y: 58 },
  { x: 48, y: 55 },
  { x: 63, y: 48 },
];

const floorCandidates = (want: Pt, step = 1.5): Pt[] => {
  const pts: Pt[] = [];
  for (let y = FLOOR.cy - FLOOR.ry; y <= FLOOR.cy + FLOOR.ry + 0.01; y += step) {
    for (let x = FLOOR.cx - FLOOR.rx; x <= FLOOR.cx + FLOOR.rx + 0.01; x += step) {
      const p = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
      if (inFloor(p)) pts.push(p);
    }
  }
  return pts.sort((a, b) => Math.hypot(a.x - want.x, a.y - want.y) - Math.hypot(b.x - want.x, b.y - want.y));
};

const padBox = (b: Box, p: number): Box => ({ l: b.l - p, r: b.r + p, t: b.t - p, b: b.b + p });

/** True if the straight walk from `a` to `b` passes through `box` (sampled). */
const pathHits = (a: Pt, b: Pt, box: Box) => {
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (x >= box.l && x <= box.r && y >= box.t && y <= box.b) return true;
  }
  return false;
};

/** Pick the nearest spot to `want` whose box clears every blocker; falls back to a full candidate scan. */
const placeClear = (
  want: Pt,
  boxAt: (p: Pt) => Box,
  blocked: Box[],
  nudges: Pt[] = SIB_NUDGES,
  candidates?: Pt[],
  opts?: { from?: Pt; avoidPath?: Box },
): Pt => {
  let best = want;
  let bestHit = Infinity;
  let bestCross = true;
  let bestDist = Infinity;
  const from = opts?.from;
  const avoid = opts?.avoidPath;
  const consider = (p: Pt) => {
    if (!candidates && !inFloor(p)) return false;
    if (p.x < 4 || p.x > 96 || p.y < 8 || p.y > 96) return false;
    const hit = blocked.reduce((sum, b) => sum + overlap(boxAt(p), b), 0);
    const cross = !!(from && avoid && pathHits(from, p, avoid));
    const dist = Math.hypot(p.x - want.x, p.y - want.y);
    const better =
      hit < bestHit ||
      (hit === bestHit && cross !== bestCross && !cross) ||
      (hit === bestHit && cross === bestCross && dist < bestDist);
    if (better) {
      best = p;
      bestHit = hit;
      bestCross = cross;
      bestDist = dist;
    }
    return hit === 0 && !cross;
  };
  if (consider(want)) return best;
  for (const n of nudges) if (consider({ x: want.x + n.x, y: want.y + n.y })) return best;
  for (const p of candidates ?? floorCandidates(want)) if (consider(p)) return best;
  // No zero-hit non-crossing spot: still return the least-overlap (preferring non-crossing) pick above.
  return best;
};

/** Candidate band for keepsakes: back moss shelf, including just above the walkable floor. */
const keepsakeCandidates = (want: Pt): Pt[] => {
  const pts: Pt[] = [];
  for (let y = 18; y <= 38; y += 1.5) {
    for (let x = 48; x <= 84; x += 1.5) {
      pts.push({ x, y });
    }
  }
  return pts.sort((a, b) => Math.hypot(a.x - want.x, a.y - want.y) - Math.hypot(b.x - want.x, b.y - want.y));
};

export const MOVE_MS = 1300;
const LONG_PRESS_MS = 600;
const WARM_MS = 2000;
const DOUBLE_TAP_MS = 350;
/** Hold on open moss before the fingertip ring and follow kick in (must stay clear of taps). */
const FOLLOW_HOLD_MS = 350;
/** Pointer drift (px) during the hold window that cancels lead-mode before it starts. */
const FOLLOW_HOLD_SLOP_PX = 14;
/** Stage-% per second — roughly a SPOTS hop in MOVE_MS. */
const FOLLOW_SPEED = 28;
const FOLLOW_ARRIVE = 2.2;
const FOLLOW_STOP_MS = 180;
/** Front-moss occluder sort key — wave/greet paints above this so the arm stays visible. */
const MOSS_OCCLUDER_Z = Math.round(78 * 2) + 3;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const at = (p: Pt, z?: number): CSSProperties => ({ left: `${p.x}%`, top: `${p.y}%`, zIndex: z ?? Math.round(p.y * 2) });

type Box = { l: number; t: number; r: number; b: number };
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));

/** Away-toast band (scene %): compact top pill — keep his body clear at narrow widths. */
const TOAST_KEEP: Box = { l: 6, r: 94, t: 0, b: 14 };
/** Painted food bowl keep-out around the drop point. */
const FOOD_KEEP: Box = { l: FOOD_DROP.x - 7, r: FOOD_DROP.x + 7, t: FOOD_DROP.y - 9, b: FOOD_DROP.y + 2 };

/** Main-rock hit box for a feet point (same sizing as the on-screen button). */
const mainBodyBox = (p: Pt): Box => {
  const sc = depth(p.y);
  const w = Math.max(MIN_HIT, MAIN_W * sc * HIT_W);
  const h = Math.max(MIN_HIT, MAIN_W * sc * ROCK_RATIO * HIT_H);
  return { l: p.x - w / 2, r: p.x + w / 2, t: p.y - h, b: p.y };
};

/**
 * Clamp a follow/wave feet target so his whole body stays inside the bowl and clear of
 * bed, dish, food bowl, toast band, and any extra blockers (siblings). Slides to the
 * nearest clear edge instead of entering.
 */
const clampFollowFeet = (want: Pt, extra: Box[] = []): Pt => {
  const blocked: Box[] = [padBox(BED_HIT, 1), padBox(DISH_KEEP_OUT, 1), padBox(FOOD_KEEP, 0.5), TOAST_KEEP, ...extra];
  const boxAt = (p: Pt) => mainBodyBox(p);
  // Prefer candidates whose feet sit in the floor and whose body box clears blockers.
  const considerFloor = (p: Pt) => {
    if (!inFloor(p)) return false;
    const b = boxAt(p);
    // Keep body corners near the glass from poking through the rim.
    if (!inFloor({ x: b.l + 0.5, y: p.y }) || !inFloor({ x: b.r - 0.5, y: p.y })) return false;
    return true;
  };
  let best = want;
  let bestHit = Infinity;
  let bestDist = Infinity;
  const tryPt = (p: Pt) => {
    if (!considerFloor(p)) return false;
    const hit = blocked.reduce((sum, b) => sum + overlap(boxAt(p), b), 0);
    const dist = Math.hypot(p.x - want.x, p.y - want.y);
    if (hit < bestHit || (hit === bestHit && dist < bestDist)) {
      best = p;
      bestHit = hit;
      bestDist = dist;
    }
    return hit === 0;
  };
  if (tryPt(want)) return { x: Math.round(want.x * 10) / 10, y: Math.round(want.y * 10) / 10 };
  for (const n of SIB_NUDGES) {
    const p = { x: want.x + n.x, y: want.y + n.y };
    if (tryPt(p)) return { x: Math.round(best.x * 10) / 10, y: Math.round(best.y * 10) / 10 };
  }
  for (const p of floorCandidates(want, 1.2)) {
    if (tryPt(p)) return { x: Math.round(best.x * 10) / 10, y: Math.round(best.y * 10) / 10 };
  }
  return { x: Math.round(best.x * 10) / 10, y: Math.round(best.y * 10) / 10 };
};

/** If the straight line to `to` crosses the bed, pick a clear waypoint around it. */
const bedDetour = (from: Pt, to: Pt, extra: Box[]): Pt | null => {
  const bed = padBox(BED_HIT, 1.5);
  if (!pathHits(from, to, bed)) return null;
  const midX = (BED_HIT.l + BED_HIT.r) / 2;
  const midY = (BED_HIT.t + BED_HIT.b) / 2;
  const candidates = [
    { x: midX, y: BED_HIT.b + 5 },
    { x: BED_HIT.r + 5, y: midY },
    { x: BED_HIT.l - 5, y: midY },
    { x: midX, y: BED_HIT.b + 8 },
    { x: BED_HIT.r + 7, y: BED_HIT.b + 4 },
    { x: BED_HIT.l - 7, y: BED_HIT.b + 4 },
  ].map((p) => clampFollowFeet(p, extra));
  let best = candidates[0];
  let bestScore = Infinity;
  for (const c of candidates) {
    const score = Math.hypot(c.x - from.x, c.y - from.y) + Math.hypot(c.x - to.x, c.y - to.y);
    if (score < bestScore && !pathHits(from, c, bed)) {
      best = c;
      bestScore = score;
    }
  }
  return Math.hypot(best.x - from.x, best.y - from.y) > 1.5 ? best : null;
};

/** Step toward `goal`, steering around blockers so clamp doesn't snap him backward into a pocket. */
const followStep = (prev: Pt, goal: Pt, step: number, extra: Box[]): Pt => {
  const dist = Math.hypot(goal.x - prev.x, goal.y - prev.y);
  if (dist <= 0.01) return prev;
  const aroundBed = pathHits(prev, goal, padBox(BED_HIT, 1.5));
  const ang = Math.atan2(goal.y - prev.y, goal.x - prev.x);
  const goalDist = dist;
  let best = prev;
  let bestScore = goalDist;
  const biases = aroundBed ? [0.85, -0.85, 1.3, -1.3, 0.45, -0.45, 1.8, -1.8, 0] : [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6];
  for (const bias of biases) {
    const a = ang + bias;
    const raw = { x: prev.x + Math.cos(a) * step, y: prev.y + Math.sin(a) * step };
    const cleared = clampFollowFeet(raw, extra);
    const dGoal = Math.hypot(goal.x - cleared.x, goal.y - cleared.y);
    const dPrev = Math.hypot(cleared.x - prev.x, cleared.y - prev.y);
    // Prefer progress toward the goal; require a real step so we don't jitter in place.
    if (dPrev > 0.08 && dGoal < bestScore - 0.02) {
      best = cleared;
      bestScore = dGoal;
    }
  }
  return best;
};

type Fx = { id: number; kind: "heart" | "sparkle" | "drop" | "fleck"; x: number; y: number; dx?: number; dy?: number; cls?: string };
type Drag =
  | { kind: "dish"; x: number; y: number; over: string | null }
  | { kind: "outfit"; item: OutfitId; from: RockId | null; x: number; y: number; over: string | null };

export type SceneHandlers = {
  onLongPress: (target: RockId) => void;
  onOpenPouch: () => void;
  onToggleDrawer: () => void;
  drawerOpen: boolean;
};

let fxId = 0;
/**
 * Parking feet during the away-gift / finger-lead walk. Clear of the dog bed, dish,
 * gift↔home envelope, and center lead paths like (58,44) — slot 2 stays up-back, not mid-moss.
 */
const SIB_PARK: Pt[] = [
  { x: 52, y: 28 },
  { x: 72, y: 32 },
  { x: 38, y: 30 },
];

export function Terrarium({ state, dispatch, handlers, children }: { state: State; dispatch: Dispatch<Action>; handlers: SceneHandlers; children?: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [arrived, setArrived] = useState<RockSpot>(state.rockSpot);
  const [wiggle, setWiggle] = useState<{ id: string; key: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [warming, setWarming] = useState<number | null>(null);
  /** Sibling feet currently on screen; only advances after Pebble finishes his walk. */
  const [heldSibs, setHeldSibs] = useState<{ key: string; n: number; spots: Pt[] }>({ key: "", n: -1, spots: [] });
  /** Extra park after giftFlow ends so CSS can finish the gift↔home waddle (incl. early abort). */
  const [parkHold, setParkHold] = useState(false);
  const [flowSeen, setFlowSeen] = useState(false);
  /** One-tick snap after parking so siblings teleport beside him instead of easing through his box. */
  const [returnSnap, setReturnSnap] = useState(false);
  /** Hold siblings in park briefly after a lead so their return can snap instead of easing through each other. */
  const [leadParkHold, setLeadParkHold] = useState(false);
  const lastTap = useRef<Record<number, number>>({});
  const lastNudge = useRef(0);

  /** Free feet while finger-following; null means use SPOTS[rockSpot]. */
  const [followFeet, setFollowFeet] = useState<Pt | null>(null);
  const [finger, setFinger] = useState<{ x: number; y: number; active: boolean; fading: boolean } | null>(null);
  const [followMoving, setFollowMoving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [heldFollowKey, setHeldFollowKey] = useState(`${state.rockSpot}|`);
  const [followExtras, setFollowExtras] = useState<Box[]>([]);
  const [heldExtrasKey, setHeldExtrasKey] = useState("");
  const followRef = useRef<{
    active: boolean;
    target: Pt;
    feet: Pt;
    lastFingerMove: number;
    lastTick: number;
    lastReact: number;
    wasMoving: boolean;
    wasLooking: boolean;
    timer: number;
    raf: number;
    pointerId: number | null;
  } | null>(null);
  const followFeetRef = useRef<Pt | null>(null);
  /** Sibling (and other live) keep-outs for follow clamping; synced from followExtras. */
  const followBlockedRef = useRef<Box[]>([]);
  const rockWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    followBlockedRef.current = followExtras;
  }, [followExtras]);

  const spotWalking = arrived !== state.rockSpot && !followFeet;
  const walking = spotWalking || followMoving;
  const taskKey = state.task ? `${state.task.kind}-${"foodId" in state.task ? state.task.foodId : ""}` : "";
  const giftFlow = !!(state.giftOpen || state.task?.kind === "gift" || state.rockSpot === "gift");
  // Arm hold on the gift-open edge (same render); clear flowSeen on close without dropping the hold.
  if (giftFlow && !flowSeen) {
    setFlowSeen(true);
    setParkHold(true);
  } else if (!giftFlow && flowSeen) {
    setFlowSeen(false);
  }
  const giftPark = giftFlow || parkHold;
  const leadActive = !!finger?.active || followMoving;
  if (leadActive && !leadParkHold) setLeadParkHold(true);
  /** While finger-leading (and briefly after), park siblings off the moss. */
  const followPark = leadActive || leadParkHold;
  const sibPark = giftPark || followPark;
  const sibEase = !sibPark && !returnSnap;

  // After giftFlow ends, keep parking until his CSS walk settles, then snap-release.
  useEffect(() => {
    if (giftFlow || !parkHold) return;
    const t = window.setTimeout(() => {
      setParkHold(false);
      setReturnSnap(true);
    }, MOVE_MS + 80);
    return () => window.clearTimeout(t);
  }, [giftFlow, parkHold]);

  // After a finger-lead ends, hold park a beat then snap-return so siblings don't ease through each other.
  useEffect(() => {
    if (leadActive || !leadParkHold) return;
    const t = window.setTimeout(() => {
      setLeadParkHold(false);
      setReturnSnap(true);
    }, 220);
    return () => window.clearTimeout(t);
  }, [leadActive, leadParkHold]);

  useEffect(() => {
    if (!returnSnap) return;
    const t = window.setTimeout(() => setReturnSnap(false), 64);
    return () => window.clearTimeout(t);
  }, [returnSnap]);

  useEffect(() => {
    // Spot walks yield to finger-follow; don't fire arrive mid-follow.
    if (followFeet) return;
    const spot = state.rockSpot;
    const t = window.setTimeout(
      () => {
        setArrived(spot);
        dispatch({ type: "arrive", spot });
      },
      arrived === spot ? 80 : MOVE_MS,
    );
    return () => window.clearTimeout(t);
  }, [state.rockSpot, taskKey, arrived, dispatch, followFeet]);

  // A new directed task/spot clears leftover free feet from a finger session.
  const followBlockKey = `${state.rockSpot}|${taskKey}`;
  if (heldFollowKey !== followBlockKey) {
    setHeldFollowKey(followBlockKey);
    if (!finger?.active && followFeet !== null) setFollowFeet(null);
  }

  const addFx = (items: Omit<Fx, "id">[], ttl = 1100) => {
    const made = items.map((f) => ({ ...f, id: ++fxId }));
    setFx((cur) => [...cur, ...made]);
    window.setTimeout(() => setFx((cur) => cur.filter((f) => !made.includes(f))), ttl);
  };

  // Soft moss/dust puffs under his feet while he waddles.
  useEffect(() => {
    if (!walking) return;
    const tick = () => {
      const p = followFeetRef.current ?? SPOTS[state.rockSpot];
      const from = followFeetRef.current ?? SPOTS[arrived] ?? p;
      const t = 0.35 + Math.random() * 0.35;
      const x = from.x + (p.x - from.x) * t + (Math.random() - 0.5) * 3;
      const y = from.y + (p.y - from.y) * t;
      addFx(
        [
          { kind: "fleck", x, y, dx: (Math.random() - 0.5) * 10, dy: -6 - Math.random() * 8, cls: "bg-lime-700/40" },
          { kind: "fleck", x: x + 1.2, y: y + 0.4, dx: (Math.random() - 0.5) * 8, dy: -4 - Math.random() * 6, cls: "bg-amber-800/30" },
        ],
        700,
      );
    };
    tick();
    const id = window.setInterval(tick, 280);
    return () => window.clearInterval(id);
  }, [walking, state.rockSpot, arrived]);

  useEffect(
    () => () => {
      const f = followRef.current;
      if (!f) return;
      window.clearTimeout(f.timer);
      if (f.raf) cancelAnimationFrame(f.raf);
    },
    [],
  );

  const toStage = (clientX: number, clientY: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 };
  };

  const targetAt = (clientX: number, clientY: number, attr: "data-pour" | "data-dress") => {
    for (const el of document.elementsFromPoint(clientX, clientY)) {
      const v = el.closest(`[${attr}]`)?.getAttribute(attr);
      if (v) return v;
    }
    return null;
  };
  const parseTarget = (v: string): RockId => (v === "main" ? "main" : Number(v));

  const followBusy =
    !!(state.task || state.hibernating || state.giftOpen || state.teaching || state.sleep === "asleep" || state.sleep === "settling" || state.sleep === "chanting");

  const stopFollowLoop = () => {
    const f = followRef.current;
    if (!f) return;
    window.clearTimeout(f.timer);
    if (f.raf) cancelAnimationFrame(f.raf);
  };

  const paintRockFeet = (p: Pt, z?: number) => {
    const el = rockWrapRef.current;
    if (!el) return;
    el.style.left = `${p.x}%`;
    el.style.top = `${p.y}%`;
    el.style.zIndex = String(z ?? Math.round(p.y * 2));
  };

  const tickFollow = (now: number) => {
    const f = followRef.current;
    if (!f?.active) return;
    const prev = f.feet;
    const dt = Math.min(0.05, Math.max(0.008, (now - (f.lastTick || now)) / 1000));
    f.lastTick = now;
    const extra = followBlockedRef.current;
    const target = clampFollowFeet(f.target, extra);
    // Route around the bed when the finger target sits past it — don't stop at the bed edge.
    const via = bedDetour(prev, target, extra) ?? target;
    const endDist = Math.hypot(target.x - prev.x, target.y - prev.y);
    const reduced = prefersReducedMotion();
    let next = prev;
    let moving = false;
    if (endDist > FOLLOW_ARRIVE) {
      if (reduced) {
        next = via;
      } else {
        const step = Math.min(Math.hypot(via.x - prev.x, via.y - prev.y) || endDist, FOLLOW_SPEED * dt);
        next = followStep(prev, via, step, extra);
      }
      moving = Math.hypot(next.x - prev.x, next.y - prev.y) > 0.04;
    }
    f.feet = next;
    followFeetRef.current = next;
    paintRockFeet(next);
    const fingerStill = now - f.lastFingerMove >= FOLLOW_STOP_MS;
    const looking = !moving && fingerStill && endDist <= FOLLOW_ARRIVE * 1.4;
    if (moving !== f.wasMoving || looking !== f.wasLooking || now - f.lastReact > 90) {
      f.wasMoving = moving;
      f.wasLooking = looking;
      f.lastReact = now;
      setFollowFeet(next);
      setFollowMoving(moving);
      setLookingUp(looking);
    }
    f.raf = requestAnimationFrame(tickFollow);
  };

  const beginFollow = (clientX: number, clientY: number, pointerId: number) => {
    if (followBusy || followRef.current?.active) return;
    const raw = toStage(clientX, clientY);
    if (!inFloor(raw)) return;
    const extra = followBlockedRef.current;
    const target = clampFollowFeet(raw, extra);
    const start = clampFollowFeet(followFeetRef.current ?? SPOTS[arrived] ?? SPOTS[state.rockSpot], extra);
    stopFollowLoop();
    followRef.current = {
      active: true,
      target,
      feet: start,
      lastFingerMove: performance.now(),
      lastTick: performance.now(),
      lastReact: performance.now(),
      wasMoving: true,
      wasLooking: false,
      timer: 0,
      raf: 0,
      pointerId,
    };
    followFeetRef.current = start;
    setFollowFeet(start);
    paintRockFeet(start);
    setFinger({ x: target.x, y: target.y, active: true, fading: false });
    setLookingUp(false);
    setFollowMoving(true);
    followRef.current.raf = requestAnimationFrame(tickFollow);
  };

  const updateFollowFinger = (clientX: number, clientY: number) => {
    const f = followRef.current;
    if (!f?.active) return;
    const raw = toStage(clientX, clientY);
    const target = clampFollowFeet(raw, followBlockedRef.current);
    f.target = target;
    f.lastFingerMove = performance.now();
    setFinger({ x: target.x, y: target.y, active: true, fading: false });
    setLookingUp(false);
  };

  const endFollow = (happy: boolean) => {
    const f = followRef.current;
    if (!f) return;
    stopFollowLoop();
    followRef.current = null;
    setFollowMoving(false);
    setLookingUp(false);
    setFinger((cur) => (cur ? { ...cur, active: false, fading: true } : null));
    window.setTimeout(() => setFinger(null), prefersReducedMotion() ? 40 : 420);
    if (happy && !followBusy) {
      dispatch({ type: "happyWiggle" });
    }
  };

  // ---------- Moss hold: after ~350ms, fingertip ring + Pebble follows the finger ----------
  const mossRef = useRef<{ x: number; y: number; pointerId: number; timer: number; armed: boolean } | null>(null);
  const mossDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || followBusy || followRef.current?.active) return;
    const p = toStage(e.clientX, e.clientY);
    if (!inFloor(p)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const timer = window.setTimeout(() => {
      const m = mossRef.current;
      if (!m || m.armed) return;
      m.armed = true;
      beginFollow(m.x, m.y, m.pointerId);
    }, FOLLOW_HOLD_MS);
    mossRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId, timer, armed: false };
  };
  const mossMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const m = mossRef.current;
    if (!m || m.pointerId !== e.pointerId) return;
    if (!m.armed) {
      // Moving more than FOLLOW_HOLD_SLOP_PX during the hold window cancels lead-mode.
      if (Math.hypot(e.clientX - m.x, e.clientY - m.y) > FOLLOW_HOLD_SLOP_PX) {
        window.clearTimeout(m.timer);
        mossRef.current = null;
        return;
      }
      m.x = e.clientX;
      m.y = e.clientY;
      return;
    }
    updateFollowFinger(e.clientX, e.clientY);
  };
  const mossUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const m = mossRef.current;
    mossRef.current = null;
    if (!m || m.pointerId !== e.pointerId) return;
    window.clearTimeout(m.timer);
    if (m.armed) endFollow(true);
  };
  const mossCancel = () => {
    const m = mossRef.current;
    if (m) window.clearTimeout(m.timer);
    mossRef.current = null;
    if (followRef.current?.active) endFollow(false);
  };

  // ---------- Rock and sibling pointer handling: tap = scratch, rub = more scratches, hold = trick menu ----------
  const pressRef = useRef<{ target: RockId; x: number; y: number; moved: number; lastRub: number; rubX: number; rubY: number; long: boolean; timer: number } | null>(null);

  const scratchFx = (clientX: number, clientY: number) => {
    const p = toStage(clientX, clientY);
    addFx([
      { kind: "heart", x: p.x, y: p.y, dx: -14 },
      { kind: Math.random() < 0.5 ? "sparkle" : "heart", x: p.x + 3, y: p.y - 2, dx: 18 },
    ]);
  };

  const rockDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = parseTarget(e.currentTarget.dataset.rock ?? "main");
    if (handlers.drawerOpen) {
      const outfit = state.outfits[outfitKey(target)];
      const box = e.currentTarget.getBoundingClientRect();
      const upper = (e.clientY - box.top) / box.height < 0.45;
      const item = upper ? (outfit?.head ?? outfit?.neck) : (outfit?.neck ?? outfit?.head);
      if (item) {
        e.preventDefault();
        startOutfitDrag(item, target, e);
        return;
      }
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const timer = window.setTimeout(() => {
      const p = pressRef.current;
      if (p && p.moved < 8) {
        p.long = true;
        handlers.onLongPress(target);
      }
    }, LONG_PRESS_MS);
    pressRef.current = { target, x: e.clientX, y: e.clientY, moved: 0, lastRub: e.timeStamp, rubX: e.clientX, rubY: e.clientY, long: false, timer };
  };
  const rockMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pressRef.current;
    if (!p || p.long) return;
    p.moved = Math.max(p.moved, Math.hypot(e.clientX - p.x, e.clientY - p.y));
    if (p.moved >= 8) window.clearTimeout(p.timer);
    const step = Math.hypot(e.clientX - p.rubX, e.clientY - p.rubY);
    const now = e.timeStamp;
    if (p.moved >= 8 && (step >= 36 || (step > 6 && now - p.lastRub >= 220))) {
      p.rubX = e.clientX;
      p.rubY = e.clientY;
      p.lastRub = now;
      dispatch({ type: "scratch", amount: SCRATCH_RUB, target: p.target });
      scratchFx(e.clientX, e.clientY);
    }
  };
  const rockUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = pressRef.current;
    pressRef.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    if (p.long || p.moved >= 8) return;
    dispatch({ type: "scratch", amount: SCRATCH_TAP, target: p.target });
    if (!(p.target === "main" && (state.hibernating || state.sleep === "asleep"))) scratchFx(e.clientX, e.clientY);
  };
  const rockCancel = () => {
    if (pressRef.current) window.clearTimeout(pressRef.current.timer);
    pressRef.current = null;
  };
  const rockKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const target = parseTarget(e.currentTarget.dataset.rock ?? "main");
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      dispatch({ type: "scratch", amount: SCRATCH_TAP, target });
    } else if (e.key === "t" || e.key === "T" || e.key === "ContextMenu") {
      e.preventDefault();
      handlers.onLongPress(target);
    }
  };

  // ---------- Water dish: tap = he drinks, drag = pour over him or a pebble ----------
  const dishRef = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const dishDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dishRef.current = { x: e.clientX, y: e.clientY, dragging: false };
  };
  const dishMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dishRef.current;
    if (!d) return;
    if (!d.dragging && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) d.dragging = true;
    if (d.dragging) {
      const p = toStage(e.clientX, e.clientY);
      const over = targetAt(e.clientX, e.clientY, "data-pour");
      setDrag({ kind: "dish", x: p.x, y: p.y, over });
      if (over && Math.random() < 0.35) addFx([{ kind: "drop", x: p.x + (Math.random() - 0.5) * 4, y: p.y + 2 }], 900);
    }
  };
  const dishUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = dishRef.current;
    dishRef.current = null;
    setDrag(null);
    if (!d) return;
    if (!d.dragging) {
      dispatch({ type: "dishTap" });
      return;
    }
    const over = targetAt(e.clientX, e.clientY, "data-pour");
    if (over) {
      const p = toStage(e.clientX, e.clientY);
      addFx(
        Array.from({ length: 6 }, (_, i) => ({ kind: "drop" as const, x: p.x - 4 + i * 1.6, y: p.y + (i % 2) * 2 })),
        1000,
      );
      dispatch({ type: "pour", target: parseTarget(over) });
    }
  };

  // ---------- Food on the table: double-tap to toss it in ----------
  const busy = !!(state.task || state.hibernating || state.giftOpen || state.teaching || state.sleep === "asleep" || state.sleep === "settling");
  const foodTap = (id: number, now: number) => {
    const prev = lastTap.current[id] ?? 0;
    lastTap.current[id] = now;
    if (now - prev < DOUBLE_TAP_MS) {
      lastTap.current[id] = 0;
      if (busy) dispatch({ type: "foodBlocked", id });
      else dispatch({ type: "pickFood", id });
      return;
    }
    setWiggle({ id: `food-${id}`, key: now });
  };
  const flyingRef = useRef<HTMLDivElement>(null);
  const flying = state.food.find((f) => f.phase === "flying");
  useEffect(() => {
    if (!flying) return;
    const el = flyingRef.current;
    const stage = stageRef.current;
    const done = () => dispatch({ type: "dropFood", id: flying.id });
    if (!el || !stage || typeof el.animate !== "function") {
      const t = window.setTimeout(done, 50);
      return () => window.clearTimeout(t);
    }
    const r = stage.getBoundingClientRect();
    const from = SNACKS[flying.slot];
    const dx = ((from.x - FOOD_DROP.x) / 100) * r.width;
    const dy = ((from.y - FOOD_DROP.y) / 100) * r.height;
    const lift = r.height * 0.32;
    const anim = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) rotate(0deg)` },
        { transform: `translate(${dx * 0.45}px, ${Math.min(dy, 0) * 0.5 - lift}px) rotate(200deg)`, offset: 0.5 },
        { transform: "translate(0, 0) rotate(360deg)" },
      ],
      { duration: 750, easing: "cubic-bezier(.3,.6,.5,1)" },
    );
    anim.onfinish = done;
    return () => {
      anim.onfinish = null;
      anim.cancel();
    };
  }, [flying, dispatch]);

  // ---------- Bed ----------
  const bedNudge = () => {
    if (state.sleep !== "chanting") return;
    const now = performance.now();
    if (now - lastNudge.current < 1500) return;
    lastNudge.current = now;
    dispatch({ type: "bedTap", nudge: true });
  };

  // ---------- Dormant pebbles: hold to warm ----------
  const warmTimer = useRef(0);
  const pebbleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const id = Number(e.currentTarget.dataset.pebble);
    e.currentTarget.setPointerCapture(e.pointerId);
    setWarming(id);
    window.clearTimeout(warmTimer.current);
    warmTimer.current = window.setTimeout(() => {
      setWarming(null);
      dispatch({ type: "warmPebble", siblingId: id });
    }, WARM_MS);
  };
  const pebbleUp = () => {
    window.clearTimeout(warmTimer.current);
    setWarming(null);
  };

  // ---------- Outfits: drag from the drawer onto a rock; drag off to remove ----------
  const startOutfitDrag = (item: OutfitId, from: RockId | null, e: ReactPointerEvent) => {
    const p = toStage(e.clientX, e.clientY);
    setDrag({ kind: "outfit", item, from, x: p.x, y: p.y, over: null });
    const move = (ev: PointerEvent) => {
      const q = toStage(ev.clientX, ev.clientY);
      setDrag({ kind: "outfit", item, from, x: q.x, y: q.y, over: targetAt(ev.clientX, ev.clientY, "data-dress") });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setDrag(null);
      const over = ev.type === "pointerup" ? targetAt(ev.clientX, ev.clientY, "data-dress") : null;
      if (over) dispatch({ type: "dress", target: parseTarget(over), item });
      else if (from !== null) dispatch({ type: "undress", target: from, item });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // ---------- Hatching flecks ----------
  const sibAnimEnd = (s: Sibling) => {
    if (s.phase === "cracking") {
      const p = PEBBLE_PREF[slotIndex(s.slotId) % PEBBLE_PREF.length];
      addFx(
        Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return { kind: "fleck" as const, x: p.x, y: p.y - 3, dx: Math.cos(a) * 48, dy: Math.sin(a) * 36, cls: ["bg-rose-300", "bg-amber-300", "bg-sky-300", "bg-lime-300", "bg-violet-300"][i % 5] };
        }),
        1100,
      );
      dispatch({ type: "hatched", siblingId: s.id });
      return;
    }
    dispatch({ type: "siblingAnimDone", siblingId: s.id });
  };

  // ---------- Derived scene values ----------
  const part = dayPart(state.clock);
  const night = part === "night";
  const stage = growthStage(state.growth);
  const main = followFeet ?? SPOTS[state.rockSpot];
  const mainScale = depth(main.y);
  const greeting = state.task?.kind === "greet" || (state.anim === "trick" && state.motion === "wave" && !state.showQueue.length);
  // During the away wave, sit above the front-moss occluder so the stubby arm reads in a still.
  const mainZ = greeting ? Math.max(Math.round(main.y * 2), MOSS_OCCLUDER_Z + 2) : Math.round(main.y * 2);
  const dryness = state.hibernating ? 0 : Math.max(0, (20 - state.meters.water) / 20);
  const asleep = state.sleep === "asleep";
  const hatched = state.siblings.filter((s) => s.phase === "hatched");
  const bedGlow = 0.12 + state.skills.sleep * 0.6;
  const dropped = state.food.find((f) => f.phase === "dropped");
  const decorations = state.keepsakes.slice(-5);
  const following = !!finger?.active;

  // Hit boxes in stage % (the stage is square, so cqmin = %). Siblings never land on Pebble, the dish, or the bed.
  const footBox = (p: Pt, w: number, h: number): Box => ({ l: p.x - w / 2, r: p.x + w / 2, t: p.y - h, b: p.y });
  const rockBox = (p: Pt, spriteW: number): Box =>
    footBox(p, Math.max(MIN_HIT, spriteW * HIT_W), Math.max(MIN_HIT, spriteW * ROCK_RATIO * HIT_H));
  /** Sibling hit box, at least the 44px minimum on a 280px stage. */
  const sibBox = (p: Pt): Box =>
    footBox(p, Math.max(MIN_HIT, SIB_W * depth(p.y) * HIT_W), Math.max(MIN_HIT, SIB_W * depth(p.y) * ROCK_RATIO * HIT_H));
  const placeSiblings = (): Pt[] => {
    const inBed = asleep || state.sleep === "settling";
    // At home: exact named slots — no offsets, no solver, no nudging (Slice 02).
    if (!inBed && !sibPark) {
      return hatched.map((s) => ({ ...SIBLING_SLOTS[s.slotId] }));
    }
    // Bed / gift-park: temporary spots indexed by slot; nudge only in these modes.
    const preferred = hatched.map((s) => {
      const idx = slotIndex(s.slotId);
      return inBed ? SIBLING_BED[idx % 3] : SIB_PARK[idx % 3];
    });
    const rock = rockBox(main, MAIN_W * mainScale);
    const blocked: Box[] = [rock, DISH_KEEP_OUT];
    if (!inBed) blocked.push(BED_HIT);
    if (sibPark) {
      const giftPt = SPOTS.gift;
      const homePt = SPOTS.home;
      // Block his gift↔home / lead walk envelope (short path; MIN_HIT tops sit near y≈52).
      blocked.push(padBox(rockBox(giftPt, MAIN_W * depth(giftPt.y)), 3));
      blocked.push(padBox(rockBox(homePt, MAIN_W * depth(homePt.y)), 3));
      blocked.push({
        l: Math.min(giftPt.x, homePt.x) - 10,
        r: Math.max(giftPt.x, homePt.x) + 10,
        t: Math.min(giftPt.y, homePt.y) - 18,
        b: Math.max(giftPt.y, homePt.y) + 6,
      });
      const mid = { x: (giftPt.x + homePt.x) / 2, y: (giftPt.y + homePt.y) / 2 };
      blocked.push(padBox(rockBox(mid, MAIN_W * depth(mid.y)), 3));
    }
    const avoid = padBox(rock, 3);
    return preferred.map((want, i) => {
      const from = heldSibs.spots[i];
      const best = placeClear(want, sibBox, blocked, SIB_NUDGES, undefined, { from, avoidPath: avoid });
      blocked.push(padBox(sibBox(best), 2));
      return best;
    });
  };
  const desiredSibSpots = placeSiblings();
  const inBed = asleep || state.sleep === "settling";
  const desiredSibKey = sibPark
    ? `park|${hatched.map((s) => `${s.id}:${s.slotId}`).join(",")}`
    : `home|${inBed ? "bed" : "slots"}|${hatched.map((s) => `${s.id}:${s.slotId}`).join(",")}`;
  // Gift / finger-lead: park immediately. Otherwise only commit after he settles.
  const shouldCommit = sibPark || !walking;
  if (shouldCommit && (heldSibs.key !== desiredSibKey || heldSibs.n !== hatched.length)) {
    setHeldSibs({ key: desiredSibKey, n: hatched.length, spots: desiredSibSpots });
  }
  const siblingSpots = heldSibs.n === hatched.length && heldSibs.spots.length === hatched.length && heldSibs.spots.length > 0 ? heldSibs.spots : desiredSibSpots;
  const extrasKey = siblingSpots.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("|");
  if (heldExtrasKey !== extrasKey) {
    setHeldExtrasKey(extrasKey);
    setFollowExtras(siblingSpots.map((p) => padBox(sibBox(p), 0.5)));
  }

  /** Keepsake hit box: song notes use the 48px tap target (17.2% on a 280px stage); others hug the art. */
  const keepBox = (p: Pt, song: boolean): Box => {
    const size = song ? 17.2 : 6.5;
    return { l: p.x - size / 2, r: p.x + size / 2, t: p.y - size / 2, b: p.y + size / 2 };
  };
  const placeKeepsakes = (): Pt[] => {
    const blocked: Box[] = [BED_HIT, DISH_KEEP_OUT, rockBox(main, MAIN_W * mainScale)];
    for (const p of siblingSpots) blocked.push(sibBox(p));
    return decorations.map((g, i) => {
      const song = g.kind === "song" || g.kind === "sketchSong";
      const want = KEEPSAKE_PREF[i % KEEPSAKE_PREF.length];
      const best = placeClear(want, (p) => keepBox(p, song), blocked, SIB_NUDGES, keepsakeCandidates(want));
      blocked.push(keepBox(best, song));
      return best;
    });
  };
  const keepsakeSpots = placeKeepsakes();

  const pebbleBox = (p: Pt): Box => {
    const w = Math.max(MIN_HIT, 12 * depth(p.y));
    const h = Math.max(MIN_HIT, 10 * depth(p.y));
    return footBox(p, w, h);
  };
  const placePebbles = (): Pt[] => {
    const dormant = state.siblings.filter((s) => s.phase !== "hatched");
    // Pad Pebble's box so 44px egg hit targets can't graze his corners on a 280px stage.
    const blocked: Box[] = [padBox(BED_HIT, 1), padBox(DISH_KEEP_OUT, 1), padBox(rockBox(main, MAIN_W * mainScale), 2)];
    for (const p of siblingSpots) blocked.push(padBox(sibBox(p), 1));
    for (const p of keepsakeSpots) blocked.push(keepBox(p, true));
    return dormant.map((s, i) => {
      const want = PEBBLE_PREF[slotIndex(s.slotId) % PEBBLE_PREF.length] ?? PEBBLE_PREF[i % PEBBLE_PREF.length];
      const best = placeClear(want, pebbleBox, blocked, SIB_NUDGES, floorCandidates(want, 1));
      blocked.push(padBox(pebbleBox(best), 1));
      return best;
    });
  };
  const pebbleSpots = placePebbles();
  const pebbleById = Object.fromEntries(state.siblings.filter((s) => s.phase !== "hatched").map((s, i) => [s.id, pebbleSpots[i]]));

  const walkFrom = SPOTS[arrived] ?? main;
  // While following, face the finger; otherwise face the spot he's walking to.
  const walkDx = following && finger ? finger.x - main.x : main.x - walkFrom.x;
  const walkDy = following && finger ? finger.y - main.y : main.y - walkFrom.y;
  const walkLean = walking ? Math.sign(walkDx) || Math.sign(walkDy) * 0.3 : 0;
  /** Idle / bite / sip / tricks / gift / sleep face front; only travel picks a turnaround view. */
  const frontAnims = new Set(["bite", "sip", "trick", "fumble", "proud", "cheer", "nuzzle", "curl", "stretch"]);
  const faceFront =
    lookingUp ||
    (!walking && !following) ||
    asleep ||
    state.hibernating ||
    state.giftOpen ||
    frontAnims.has(state.anim);
  let facing: RockFacing = "front";
  let facingFlip = false;
  if (!faceFront) {
    const ax = Math.abs(walkDx);
    const ay = Math.abs(walkDy);
    if (walkDy < -1.5 && ay >= ax * 0.85) facing = "back";
    else if (walkDy > 1.5 && ay >= ax * 0.45) facing = "threeQuarter";
    else facing = "side";
    facingFlip = walkDx < -0.5;
  }

  return (
    <div
      ref={stageRef}
      data-stage=""
      className="pet-rock-scene relative mx-auto aspect-square w-full max-w-[720px] overflow-hidden rounded-brand bg-amber-100 shadow-[0_0_0_1px_var(--color-line)] select-none"
      style={{ containerType: "size", touchAction: drag ? "none" : "manipulation" }}
    >
      {/* The room: mossy glass bowl on a sunlit table, seen from a tilted overhead angle */}
      <Image src="/pet-rock/room-terrarium.jpg" alt="" fill priority sizes="(min-width: 768px) 720px, 100vw" className="pointer-events-none object-cover" draggable={false} />

      {/* Invisible keep-out boxes for placement tests (DOM-measured). */}
      <span
        data-keepout="bed"
        className="pointer-events-none absolute"
        style={{ left: `${BED_HIT.l}%`, top: `${BED_HIT.t}%`, width: `${BED_HIT.r - BED_HIT.l}%`, height: `${BED_HIT.b - BED_HIT.t}%` }}
        aria-hidden
      />
      <span
        data-keepout="dish"
        className="pointer-events-none absolute"
        style={{ left: `${DISH_KEEP_OUT.l}%`, top: `${DISH_KEEP_OUT.t}%`, width: `${DISH_KEEP_OUT.r - DISH_KEEP_OUT.l}%`, height: `${DISH_KEEP_OUT.b - DISH_KEEP_OUT.t}%` }}
        aria-hidden
      />
      {/* Bridge plank band — rocks with feet y > 48 paint in front; bodies must stay clear of this box. */}
      <span
        data-keepout="bridge"
        className="pointer-events-none absolute"
        style={{ left: "48%", top: "34%", width: "26%", height: "14%" }}
        aria-hidden
      />

      {/* Open moss: hold ~350ms to call Pebble over; drag and he follows. Below rocks / bed / dish. */}
      <div
        role="presentation"
        aria-label={`Open moss. Press and hold about a third of a second to call ${ROCK_NAME} over, then drag to lead him. Moving more than a small slip before the hold finishes cancels it.`}
        className="absolute rounded-[50%]"
        style={{
          left: `${FLOOR.cx - FLOOR.rx}%`,
          top: `${FLOOR.cy - FLOOR.ry}%`,
          width: `${FLOOR.rx * 2}%`,
          height: `${FLOOR.ry * 2}%`,
          zIndex: 1,
          touchAction: "none",
        }}
        onPointerDown={mossDown}
        onPointerMove={mossMove}
        onPointerUp={mossUp}
        onPointerCancel={mossCancel}
      />

      {/* Window light (tap for a sunbeam by day, warm lamplight at night) */}
      <button
        type="button"
        aria-label={night ? "Window. It is night; tap for warm lamplight." : "Window. Tap to let a sunbeam in."}
        onClick={() => dispatch({ type: "sunbeam" })}
        className="absolute rounded-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ left: `${WINDOW.l}%`, top: `${WINDOW.t}%`, width: `${WINDOW.w}%`, height: `${WINDOW.h}%`, minWidth: 48, minHeight: 48, zIndex: 2 }}
      />

      {/* The rearranging cushion */}
      <div
        className="pet-rock-cushion pointer-events-none absolute"
        style={{
          ...at(CUSHION[state.cushion], Math.round(CUSHION[state.cushion].y * 2) - 1),
          width: `${9.8 * depth(CUSHION[state.cushion].y)}cqmin`,
          aspectRatio: "10 / 8",
          transform: `translate(-50%, -100%) rotate(${CUSHION[state.cushion].rotate ?? 0}deg)`,
        }}
        aria-hidden
      >
        <span className="absolute inset-x-[8%] -bottom-[6%] h-[30%] rounded-full bg-stone-900/30 blur-[3px]" />
        <Image src="/pet-rock/room-cushion.png" alt="" fill sizes="80px" className="object-contain" draggable={false} />
      </div>

      {/* Keepsake decorations along the back of the moss */}
      {decorations.map((g, i) => {
        const p = keepsakeSpots[i] ?? KEEPSAKE_PREF[i % KEEPSAKE_PREF.length];
        const song = g.kind === "song" || g.kind === "sketchSong";
        return (
          <div key={g.id} className="absolute -translate-x-1/2 -translate-y-full" style={{ ...at(p, 5), width: "6.5cqmin", height: "5cqmin" }}>
            <span className="pointer-events-none absolute inset-x-[10%] -bottom-[8%] h-[28%] rounded-full bg-stone-900/25 blur-[2px]" aria-hidden />
            {song ? (
              <button
                type="button"
                aria-label="Music note keepsake. Tap to replay his song."
                onClick={() => dispatch({ type: "replaySong", seed: g.seed, kind: g.kind })}
                className="absolute top-1/2 left-1/2 min-h-tap min-w-tap -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-3 focus-visible:outline-primary"
              >
                <span className="absolute inset-0 m-auto block" style={{ width: "6.5cqmin", height: "5cqmin" }}>
                  <GiftArt kind={g.kind} seed={g.seed} small />
                </span>
              </button>
            ) : (
              <GiftArt kind={g.kind} seed={g.seed} small />
            )}
          </div>
        );
      })}

      {/* Dog bed: painted into the room. The hit box and glow sit on it; the front rim is redrawn above Pebble. */}
      <button
        type="button"
        aria-label="Dog bed. Tap to play the sleepy song."
        onClick={() => dispatch({ type: "bedTap" })}
        onPointerEnter={(e) => e.pointerType === "mouse" && bedNudge()}
        onPointerMove={(e) => e.pointerType !== "mouse" && e.buttons && bedNudge()}
        className="absolute rounded-[50%] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ left: `${BED_HIT.l}%`, top: `${BED_HIT.t}%`, width: `${BED_HIT.r - BED_HIT.l}%`, height: `${BED_HIT.b - BED_HIT.t}%`, zIndex: 3 }}
      />
      <span
        className="pet-rock-bed-shimmer pointer-events-none absolute mix-blend-screen"
        style={
          {
            left: `${BED_FRONT.l - 3}%`,
            top: `${BED_HIT.t - 3}%`,
            width: `${BED_FRONT.r - BED_FRONT.l + 6}%`,
            height: `${BED_FRONT.b - BED_HIT.t + 5}%`,
            background: "radial-gradient(closest-side, transparent 62%, var(--color-amber-200) 84%, transparent 100%)",
            zIndex: Math.round(SPOTS.bed.y * 2) + 5,
            "--pr-glow": bedGlow,
          } as CSSProperties
        }
        aria-hidden
      />
      <div
        className="pointer-events-none absolute"
        style={{ left: `${BED_FRONT.l}%`, top: `${BED_FRONT.t}%`, width: `${BED_FRONT.r - BED_FRONT.l}%`, height: `${BED_FRONT.b - BED_FRONT.t}%`, zIndex: Math.round(SPOTS.bed.y * 2) + 4 }}
        aria-hidden
      >
        <Image src="/pet-rock/room-bed-rim.png" alt="" fill sizes="(min-width: 768px) 170px, 25vw" className="object-fill" draggable={false} />
      </div>

      {/* Water dish */}
      <button
        type="button"
        aria-label="Water dish. Tap and he walks over for a sip. Drag it over him or a pebble to pour."
        onPointerDown={dishDown}
        onPointerMove={dishMove}
        onPointerUp={dishUp}
        onPointerCancel={() => {
          dishRef.current = null;
          setDrag(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            dispatch({ type: "dishTap" });
          }
        }}
        className={cn("absolute -translate-x-1/2 rounded-[50%] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary", drag?.kind === "dish" && "opacity-40")}
        style={{
          left: `${DISH.x}%`,
          bottom: `${100 - DISH.y}%`,
          width: `${DISH_BOX.r - DISH_BOX.l}%`,
          height: `${DISH_BOX.b - DISH_BOX.t}%`,
          minWidth: 48,
          minHeight: 48,
          zIndex: Math.round(DISH.y * 2),
          touchAction: "none",
        }}
      >
        <span className="pointer-events-none absolute inset-x-[6%] -bottom-[7%] h-[34%] rounded-full bg-stone-900/35 blur-[4px]" aria-hidden />
        <Image src="/pet-rock/room-dish.png" alt="" fill sizes="(min-width: 768px) 110px, 15vw" className="pointer-events-none object-fill" draggable={false} />
        {state.anim === "sip" ? (
          <svg viewBox="0 0 60 30" className="pet-rock-ripple pointer-events-none absolute top-[28%] left-[18%] h-[34%] w-[60%] fill-none stroke-white/90" strokeWidth="1.4" aria-hidden>
            <ellipse cx="30" cy="15" rx="9" ry="3.5" />
            <ellipse cx="30" cy="15" rx="18" ry="7" />
          </svg>
        ) : null}
      </button>

      {/* Dropped snack */}
      {dropped ? (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ ...at(FOOD_DROP, Math.round(FOOD_DROP.y * 2) + 1), width: "6cqmin", height: "4.5cqmin" }} aria-hidden>
          <div className={cn("h-full w-full origin-bottom transition-transform duration-[1500ms]", state.anim === "bite" && "scale-[0.45]")}>
            <FoodArt kind={dropped.kind} />
          </div>
        </div>
      ) : null}
      {flying ? (
        <div ref={flyingRef} className="pointer-events-none absolute" style={{ ...at(FOOD_DROP, 250), width: "6cqmin", height: "4.5cqmin", marginLeft: "-3cqmin", marginTop: "-4.5cqmin" }} aria-hidden>
          <FoodArt kind={flying.kind} />
        </div>
      ) : null}

      {/* Dormant and hatching pebbles */}
      {state.siblings
        .filter((s) => s.phase !== "hatched")
        .map((s) => {
          const p = pebbleById[s.id] ?? PEBBLE_PREF[slotIndex(s.slotId) % PEBBLE_PREF.length];
          const done = [s.hatch.warm, s.hatch.water, s.hatch.sun];
          return (
            <div
              key={s.id}
              data-pour={s.id}
              role="button"
              tabIndex={0}
              aria-label={`Sleepy baby pebble. ${done.filter(Boolean).length} of 3 hatching steps done. Hold to warm it.`}
              data-pebble={s.id}
              onPointerDown={pebbleDown}
              onPointerUp={pebbleUp}
              onPointerCancel={pebbleUp}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  dispatch({ type: "warmPebble", siblingId: s.id });
                }
              }}
              className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
              style={{ ...at(p), width: `${12 * depth(p.y)}cqmin`, height: `${10 * depth(p.y)}cqmin`, minWidth: 44, minHeight: 44, touchAction: "none" }}
            >
              <span
                className="pointer-events-none absolute inset-[-30%] rounded-full bg-amber-300 blur-lg transition-opacity"
                style={{ opacity: warming === s.id ? 0.85 : s.hatch.warm ? 0.25 : 0, transitionDuration: warming === s.id ? `${WARM_MS}ms` : "300ms" }}
                aria-hidden
              />
              <span
                className={cn("relative block", s.phase === "cracking" && "pet-rock-cracking")}
                style={{ width: `${9 * depth(p.y)}cqmin`, height: `${7 * depth(p.y)}cqmin` }}
                onAnimationEnd={(e) => e.target === e.currentTarget && sibAnimEnd(s)}
              >
                <svg viewBox="0 0 40 30" className="h-full w-full overflow-visible" aria-hidden>
                  <g filter="url(#pr-soft)">
                    <ellipse cx="20" cy="27" rx="15" ry="3" className="fill-stone-700/20" />
                    <ellipse cx="20" cy="18" rx="15" ry="11" className={s.hatch.water ? "fill-stone-400" : "fill-stone-300"} />
                    <path d="M11 13 Q18 8 27 11" className="fill-none stroke-white/70" strokeWidth="1.6" strokeLinecap="round" />
                  </g>
                  {s.phase === "cracking" ? <path d="M12 16 L17 20 L21 15 L25 21 L29 17" className="fill-none stroke-stone-600" strokeWidth="1" /> : null}
                </svg>
              </span>
              <span className="absolute -top-[18%] flex gap-1" aria-hidden>
                {done.map((d, i) => (
                  <span
                    key={i}
                    className={cn("pet-rock-dot block h-2 w-2 rounded-full", d ? ["bg-amber-400", "bg-sky-400", "bg-yellow-300"][i] : "bg-stone-300/70")}
                    style={{ animationDelay: `${i * 0.3}s` }}
                  />
                ))}
              </span>
            </div>
          );
        })}

      {/* Hatched siblings */}
      {hatched.map((s, i) => {
        const p = siblingSpots[i];
        const sleepy = asleep || state.hibernating || state.sleep === "settling";
        return (
          <div
            key={s.id}
            data-pour={s.id}
            data-dress={s.id}
            role="button"
            tabIndex={0}
            aria-label={`${s.name}, a baby rock. Tap to scratch, hold to have ${ROCK_NAME} teach a trick.`}
            data-rock={s.id}
            data-slot={s.slotId}
            data-feet-x={p.x}
            data-feet-y={p.y}
            data-sib-tap=""
            onPointerDown={rockDown}
            onPointerMove={rockMove}
            onPointerUp={rockUp}
            onPointerCancel={rockCancel}
            onKeyDown={rockKey}
            onContextMenu={(e) => e.preventDefault()}
            className={cn(
              "absolute -translate-x-1/2 -translate-y-full rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
              drag?.kind === "outfit" && drag.over === String(s.id) && "ring-4 ring-amber-300/70",
            )}
            style={{
              ...at(p),
              // Tap: max(15.8% of stage, 44px), square, feet at bottom-center.
              width: `${MIN_HIT}cqmin`,
              height: `${MIN_HIT}cqmin`,
              minWidth: 44,
              minHeight: 44,
              // Snap while parked / returning from park; ease only for later follow walks.
              transition: sibEase
                ? "left 1.7s cubic-bezier(0.4, 0, 0.2, 1), top 1.7s cubic-bezier(0.4, 0, 0.2, 1), width 1.7s cubic-bezier(0.4, 0, 0.2, 1), height 1.7s cubic-bezier(0.4, 0, 0.2, 1)"
                : "none",
              touchAction: "none",
            }}
          >
            <div
              data-sib-sprite=""
              className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2"
              style={{
                width: `${SIB_W * depth(p.y)}cqmin`,
                height: `${SIB_W * depth(p.y) * ROCK_RATIO}cqmin`,
                transition: sibEase ? "width 1.7s cubic-bezier(0.4, 0, 0.2, 1), height 1.7s cubic-bezier(0.4, 0, 0.2, 1)" : "none",
              }}
            >
              <RockFigure
                look={{
                  src: "/pet-rock/rock-watercolor.png",
                  anim: s.anim === "idle" && state.hibernating ? "curl" : s.anim,
                  animKey: s.animKey,
                  motion: s.motion,
                  walking: walking && !sleepy,
                  walkLean: walking && !sleepy ? walkLean : 0,
                  facing: faceFront || sleepy ? "front" : facing,
                  facingFlip: faceFront || sleepy ? false : facingFlip,
                  asleep: sleepy && !state.hibernating,
                  drowsy: state.sleep === "drowsy",
                  hibernating: false,
                  wet: false,
                  dryness: 0,
                  stage: "little",
                  trait: null,
                  outfit: state.outfits[outfitKey(s.id)],
                  tint: { hue: s.hue, saturate: s.saturate },
                  depthY: p.y,
                  dayPart: part,
                }}
                onAnimEnd={() => sibAnimEnd(s)}
              />
            </div>
            <span className="pointer-events-none absolute -bottom-[1.6em] left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-2 text-base whitespace-nowrap text-ink-muted">{s.name}</span>
          </div>
        );
      })}

      {/* Pebble, the main rock */}
      <div
        ref={rockWrapRef}
        data-pour="main"
        data-dress="main"
        role="button"
        tabIndex={0}
        aria-label={
          state.hibernating
            ? `${ROCK_NAME} is hibernating. Drag the water dish over him and tap the window for light.`
            : asleep
              ? `${ROCK_NAME} is asleep. Tap to wake him.`
              : `${ROCK_NAME}. Tap or rub to scratch. Hold on open moss to lead him. Hold him, or press T, to teach a trick.`
        }
        data-rock="main"
        onPointerDown={rockDown}
        onPointerMove={rockMove}
        onPointerUp={rockUp}
        onPointerCancel={rockCancel}
        onKeyDown={rockKey}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          "absolute -translate-x-1/2 -translate-y-full rounded-[40%] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary",
          drag && drag.over === "main" && "ring-4 ring-amber-300/70",
          state.giftOpen && "z-[420]!",
        )}
        style={{
          ...at(main, mainZ),
          width: `${Math.max(MIN_HIT, MAIN_W * mainScale * HIT_W)}cqmin`,
          height: `${Math.max(MIN_HIT, MAIN_W * mainScale * ROCK_RATIO * HIT_H)}cqmin`,
          minWidth: 44,
          minHeight: 44,
          transition: followFeet
            ? "none"
            : `left ${MOVE_MS}ms cubic-bezier(0.4, 0, 0.2, 1), top ${MOVE_MS}ms cubic-bezier(0.4, 0, 0.2, 1), width ${MOVE_MS}ms cubic-bezier(0.4, 0, 0.2, 1), height ${MOVE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          touchAction: "none",
        }}
      >
        <div
          data-main-sprite=""
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2"
          style={{
            width: `${MAIN_W * mainScale}cqmin`,
            height: `${MAIN_W * mainScale * ROCK_RATIO}cqmin`,
            transition: followFeet ? "none" : `width ${MOVE_MS}ms cubic-bezier(0.4, 0, 0.2, 1), height ${MOVE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          }}
        >
          <RockFigure
            look={{
              src: mainSprite(state),
              anim: state.anim,
              animKey: state.animKey,
              motion: state.motion,
              walking: walking && !lookingUp,
              walkLean: lookingUp ? 0 : walkLean,
              facing,
              facingFlip,
              asleep,
              drowsy: state.sleep === "drowsy" || state.sleep === "chanting",
              hibernating: state.hibernating,
              wet: state.wet,
              dryness,
              stage,
              trait: state.trait,
              outfit: state.outfits.main,
              beats: 8,
              depthY: main.y,
              dayPart: part,
              lookingUp,
            }}
            onAnimEnd={() => dispatch({ type: "animDone" })}
          />
        </div>
        {state.hibernating ? (
          <span className="pointer-events-none absolute -bottom-[14%] left-1/2 flex -translate-x-1/2 gap-1.5" aria-hidden>
            <span className={cn("h-2.5 w-2.5 rounded-full", state.wet ? "bg-sky-400" : "bg-stone-300")} />
            <span className={cn("h-2.5 w-2.5 rounded-full", state.sunny ? "bg-yellow-300" : "bg-stone-300")} />
          </span>
        ) : null}
      </div>

      {/* Soft moss tufts that sway when he waddles past */}
      {MOSS_TUFTS.map((t, i) => {
        const near = Math.hypot(t.x - main.x, t.y - main.y) < 14;
        return (
          <span
            key={i}
            className={cn("pet-rock-moss-tuft pointer-events-none absolute -translate-x-1/2 -translate-y-full", walking && near && "pet-rock-moss-sway")}
            style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${5 + (i % 3)}cqmin`, height: `${3.2 + (i % 2)}cqmin`, zIndex: Math.round(t.y * 2) + 1, animationDelay: `${i * 0.07}s` }}
            aria-hidden
          />
        );
      })}

      {/* Foreground masks cut from the painting: ferns, bridge, front moss, glass rim */}
      {OCCLUDERS.map((o) => (
        <div key={o.src} className="pointer-events-none absolute inset-0" style={{ zIndex: o.z ?? Math.round(o.y * 2) + 3 }} aria-hidden>
          <Image src={o.src} alt="" fill sizes="720px" className="object-cover" draggable={false} />
        </div>
      ))}

      {/* Bed cushion dips when he settles in */}
      {asleep || state.sleep === "settling" || state.anim === "nuzzle" ? (
        <span
          className="pet-rock-bed-dip pointer-events-none absolute rounded-[50%] bg-rose-300/25 mix-blend-multiply"
          style={{ left: `${(BED_HIT.l + BED_HIT.r) / 2}%`, top: `${(BED_HIT.t + BED_HIT.b) / 2 + 2}%`, width: `${(BED_HIT.r - BED_HIT.l) * 0.55}%`, height: `${(BED_HIT.b - BED_HIT.t) * 0.35}%`, transform: "translate(-50%, -50%)", zIndex: Math.round(SPOTS.bed.y * 2) + 1 }}
          aria-hidden
        />
      ) : null}

      {/* Need ping bubble */}
      <NeedPing state={state} main={main} scale={mainScale} />

      {/* Sunbeam by day, warm lamplight by night, both through the window */}
      {state.sun > 0 ? (
        <div key={state.sun} className="pet-rock-sunbeam pointer-events-none absolute inset-0" style={{ zIndex: 300 }} aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id="pr-beam" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className={night ? "[stop-color:var(--color-orange-200)]" : "[stop-color:var(--color-yellow-100)]"} stopOpacity="0.95" />
                <stop offset="1" className={night ? "[stop-color:var(--color-amber-300)]" : "[stop-color:var(--color-yellow-200)]"} stopOpacity="0.12" />
              </linearGradient>
            </defs>
            <path d="M4 0 L28 0 L78 82 L30 92 Z" fill="url(#pr-beam)" />
          </svg>
        </div>
      ) : null}

      {/* Day / dusk / night: the same painting, tinted */}
      <div className="pointer-events-none absolute inset-0 transition-opacity duration-[2000ms]" style={{ zIndex: 290, opacity: part === "day" || part === "morning" ? 1 : 0 }} aria-hidden>
        <div className="absolute -top-[20%] -left-[10%] h-[70%] w-[55%] rounded-full bg-yellow-100/20 blur-3xl" />
      </div>
      <div
        className="pointer-events-none absolute inset-0 bg-orange-300/25 mix-blend-multiply transition-opacity duration-[2000ms]"
        style={{ zIndex: 291, opacity: part === "dusk" ? 1 : 0 }}
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-indigo-900/50 mix-blend-multiply transition-opacity duration-[2000ms]" style={{ zIndex: 292, opacity: night ? 1 : 0 }} aria-hidden />
      {night ? <div className="pointer-events-none absolute -top-[10%] -left-[10%] h-[60%] w-[50%] rounded-full bg-amber-200/25 blur-3xl" style={{ zIndex: 293 }} aria-hidden /> : null}

      {/* On the table, outside the glass: snacks, pebble pouch, hat box */}
      {state.food.map((f) =>
        f.phase === "shelf" ? (
          <button
            key={f.id}
            type="button"
            aria-label={`${f.kind === "moss" ? "Moss bit" : "Pebble snack"}. Double-tap to toss it in.`}
            onClick={(e) => foodTap(f.id, e.timeStamp)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (busy) dispatch({ type: "foodBlocked", id: f.id });
                else dispatch({ type: "pickFood", id: f.id });
              }
            }}
            className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-lg pb-[0.6cqmin] focus-visible:outline-3 focus-visible:outline-primary"
            style={{ ...at(SNACKS[f.slot], 200), minWidth: 48, minHeight: 48, width: "11cqmin", height: "9cqmin" }}
          >
            <span
              key={wiggle?.id === `food-${f.id}` ? wiggle.key : 0}
              className={cn("relative block", wiggle?.id === `food-${f.id}` && "pet-rock-hint-wiggle")}
              style={{ width: "8cqmin", height: "6cqmin" }}
            >
              <span className="absolute inset-x-[8%] -bottom-[4%] h-[30%] rounded-full bg-stone-900/30 blur-[3px]" aria-hidden />
              <span className="relative block h-full w-full">
                <FoodArt kind={f.kind} />
              </span>
            </span>
          </button>
        ) : null,
      )}
      <button
        type="button"
        aria-label="Pebble pouch. Tap to see the adopt-a-baby-rock sheet."
        onClick={handlers.onOpenPouch}
        className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-lg pb-[0.8cqmin] focus-visible:outline-3 focus-visible:outline-primary"
        style={{ ...at(POUCH, 200), minWidth: 48, minHeight: 48, width: "12cqmin", height: "12cqmin" }}
      >
        <span className="relative block" style={{ width: "10cqmin", height: "10cqmin" }}>
          <span className="absolute inset-x-[10%] bottom-0 h-[22%] rounded-full bg-stone-900/30 blur-[3px]" aria-hidden />
          <span className="relative block h-full w-full">
            <PouchArt />
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label={handlers.drawerOpen ? "Hat box. Tap to close the outfit drawer." : "Hat box. Tap to open the outfit drawer."}
        aria-expanded={handlers.drawerOpen}
        onClick={handlers.onToggleDrawer}
        className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-lg pb-[0.8cqmin] focus-visible:outline-3 focus-visible:outline-primary"
        style={{ ...at(HATBOX, 200), minWidth: 48, minHeight: 48, width: "12cqmin", height: "12cqmin" }}
      >
        <span className="relative block" style={{ width: "10.5cqmin", height: "10.5cqmin" }}>
          <span className="absolute inset-x-[8%] bottom-0 h-[22%] rounded-full bg-stone-900/30 blur-[3px]" aria-hidden />
          <span className="relative block h-full w-full">
            <HatBoxArt open={handlers.drawerOpen} />
          </span>
        </span>
      </button>

      {/* Outfit drawer (top left, clear of the hat box) */}
      {handlers.drawerOpen ? (
        <div className="pet-rock-pop absolute top-[2%] left-[1.5%] max-h-[90%] overflow-y-auto rounded-2xl border border-orange-200 bg-orange-50/95 p-2 shadow-md" style={{ zIndex: 330, width: "min(60%, 330px)" }}>
          <div className="flex items-center justify-between gap-2 pb-1 pl-1">
            <p className="text-base font-semibold text-ink">Drag onto a rock</p>
            <button
              type="button"
              onClick={handlers.onToggleDrawer}
              className="min-h-tap rounded-xl px-3 text-base font-semibold text-primary hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-primary"
            >
              Done
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(Object.keys(OUTFITS) as OutfitId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-label={`${OUTFITS[id].label}. Drag it onto ${ROCK_NAME} or a baby rock. Press Enter to put it on ${ROCK_NAME}.`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  startOutfitDrag(id, null, e);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    dispatch({ type: "dress", target: "main", item: id });
                  }
                }}
                className="flex min-h-tap min-w-tap flex-col items-center justify-center rounded-xl bg-white/70 p-1 focus-visible:outline-3 focus-visible:outline-primary"
                style={{ touchAction: "none" }}
              >
                <span className="block h-10 w-14">
                  <OutfitIcon item={id} />
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Drag ghosts */}
      {drag?.kind === "dish" ? (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 -rotate-[25deg]"
          style={{ ...at(drag, 400), width: `${DISH_BOX.r - DISH_BOX.l}cqmin`, height: `${DISH_BOX.b - DISH_BOX.t}cqmin` }}
          aria-hidden
        >
          <Image src="/pet-rock/room-dish.png" alt="" fill sizes="110px" className="object-fill" draggable={false} />
        </div>
      ) : null}
      {drag?.kind === "outfit" ? (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ ...at(drag, 400), width: "14cqmin", height: "10cqmin" }} aria-hidden>
          <OutfitIcon item={drag.item} />
        </div>
      ) : null}

      {/* Particles */}
      {fx.map((f) =>
        f.kind === "drop" ? (
          <span key={f.id} className="pet-rock-drop pointer-events-none absolute h-3 w-2 rounded-b-full rounded-t-[60%] bg-sky-400/80" style={{ ...at(f, 410) }} aria-hidden />
        ) : f.kind === "fleck" ? (
          <span
            key={f.id}
            className={cn("pet-rock-fleck pointer-events-none absolute h-2.5 w-2.5 rounded-full", f.cls)}
            style={{ ...at(f, 410), "--pr-dx": `${f.dx}px`, "--pr-dy": `${f.dy}px` } as CSSProperties}
            aria-hidden
          />
        ) : (
          <span key={f.id} className="pet-rock-float pointer-events-none absolute h-7 w-7" style={{ ...at(f, 410), "--pr-dx": `${f.dx ?? 0}px` } as CSSProperties} aria-hidden>
            {f.kind === "heart" ? <HeartArt /> : <SparkleArt />}
          </span>
        ),
      )}

      {/* Soft glowing fingertip ring while leading Pebble across the moss */}
      {finger ? (
        <span
          className={cn("pet-rock-finger-ring pointer-events-none absolute -translate-x-1/2 -translate-y-1/2", finger.fading ? "pet-rock-finger-ring-out" : "pet-rock-finger-ring-in")}
          style={{ left: `${finger.x}%`, top: `${finger.y}%`, zIndex: 360 }}
          aria-hidden
        />
      ) : null}

      {children}
    </div>
  );
}

function NeedPing({ state, main, scale }: { state: State; main: Pt; scale: number }) {
  if (state.hibernating || state.sleep === "asleep" || state.giftOpen) return null;
  const low = (["water", "food", "scratches"] as const).filter((n) => state.meters[n] < NEED_AT).sort((a, b) => state.meters[a] - state.meters[b])[0];
  if (!low) return null;
  const copy = { water: "Thirsty", food: "Hungry", scratches: "Itchy" }[low];
  return (
    <div
      className="pet-rock-pop pointer-events-none absolute -translate-x-1/2 rounded-full border border-orange-200 bg-white/90 px-3 py-1 text-base font-semibold whitespace-nowrap text-ink shadow-sm"
      style={{ left: `${main.x}%`, top: `calc(${main.y}% - ${MAIN_W * scale * ROCK_RATIO + 6}cqmin)`, zIndex: 320, transition: `left ${MOVE_MS}ms ease-in-out, top ${MOVE_MS}ms ease-in-out` }}
      role="status"
    >
      {copy}
    </div>
  );
}
