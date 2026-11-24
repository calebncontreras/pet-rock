"use client";

import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { DogBedBack, DogBedFront, FoodArt, GiftArt, HatBoxArt, HeartArt, OutfitIcon, PaperGrain, PouchArt, SparkleArt, WaterDishArt } from "./art";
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
  timeOfDay,
  type Action,
  type CushionSpot,
  type OutfitId,
  type RockId,
  type RockSpot,
  type Sibling,
  type State,
} from "./game";

/** Positions are % of the stage: x is the horizontal center, y is where the feet touch the floor. */
type Pt = { x: number; y: number };
const SPOTS: Record<RockSpot, Pt> = {
  home: { x: 40, y: 84 },
  partway: { x: 52, y: 81 },
  bed: { x: 64, y: 80 },
  water: { x: 27, y: 88 },
  food: { x: 43, y: 92 },
  gift: { x: 40, y: 92 },
  wanderA: { x: 27, y: 73 },
  wanderB: { x: 50, y: 72 },
};
const BED: Pt = { x: 64, y: 85 };
const DISH: Pt = { x: 14, y: 90 };
const FOOD_DROP: Pt = { x: 53, y: 94 };
const SIBLING_OFFSETS: Pt[] = [
  { x: -13, y: 3 },
  { x: 13, y: 4 },
  { x: -21, y: -5 },
];
const SIBLING_BED: Pt[] = [
  { x: 49, y: 89 },
  { x: 73, y: 90 },
  { x: 41, y: 86 },
];
const PEBBLE_SPOTS: Pt[] = [
  { x: 24, y: 62 },
  { x: 49, y: 60 },
  { x: 33, y: 95 },
];
const SILL: Pt[] = [
  { x: 84.5, y: 44 },
  { x: 94, y: 44 },
  { x: 84.5, y: 61 },
];
const POUCH: Pt = { x: 94, y: 61 };
const HATBOX: Pt = { x: 89, y: 80 };
/** Portrait stages: the sill is too thin for two 48px items, so they stack and the hat box sits on the wall ledge. */
const SILL_NARROW: Pt[] = [
  { x: 89.75, y: 49 },
  { x: 89.75, y: 64.5 },
  { x: 89.75, y: 80 },
];
const POUCH_NARROW: Pt = { x: 89.75, y: 95.5 };
const HATBOX_NARROW: Pt = { x: 68, y: 31 };
const BED_NARROW: Pt = { x: 62, y: 85 };

/** Hit-box sizes in cqmin (min px where the element has one); rock height is width × 1.23. */
const ROCK_RATIO = 1.23;
const MAIN_W = 30;
const SIB_W = 16.5;
const DISH_SIZE = { w: 22, h: 11, min: 48 };
const SIB_NUDGES: Pt[] = Array.from({ length: 21 }, (_, i) => (i - 10) * 4)
  .flatMap((dx) => [0, -6, 6, -12, 12, -18, -24, -30].map((dy) => ({ x: dx, y: dy })))
  .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
const CUSHION: Record<CushionSpot, Pt & { rotate?: number }> = {
  start: { x: 30, y: 52 },
  target: { x: 11, y: 54 },
  wall: { x: 70, y: 50, rotate: 20 },
  flipped: { x: 30, y: 52, rotate: 180 },
  middle: { x: 45, y: 66 },
};

export const MOVE_MS = 1300;
const LONG_PRESS_MS = 600;
const WARM_MS = 2000;
const DOUBLE_TAP_MS = 350;

const at = (p: Pt, z?: number): CSSProperties => ({ left: `${p.x}%`, top: `${p.y}%`, zIndex: z ?? Math.round(p.y * 2) });
const clampX = (x: number) => Math.max(8, Math.min(74, x));

type Box = { l: number; t: number; r: number; b: number };
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));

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

export function Terrarium({ state, dispatch, handlers, children }: { state: State; dispatch: Dispatch<Action>; handlers: SceneHandlers; children?: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [arrived, setArrived] = useState<RockSpot>(state.rockSpot);
  const [wiggle, setWiggle] = useState<{ id: string; key: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [warming, setWarming] = useState<number | null>(null);
  const lastTap = useRef<Record<number, number>>({});
  const lastNudge = useRef(0);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = size.w > 0 && size.w < size.h;
  const sillSpots = narrow ? SILL_NARROW : SILL;

  const walking = arrived !== state.rockSpot;
  const taskKey = state.task ? `${state.task.kind}-${"foodId" in state.task ? state.task.foodId : ""}` : "";

  useEffect(() => {
    const spot = state.rockSpot;
    const t = window.setTimeout(
      () => {
        setArrived(spot);
        dispatch({ type: "arrive", spot });
      },
      arrived === spot ? 80 : MOVE_MS,
    );
    return () => window.clearTimeout(t);
  }, [state.rockSpot, taskKey, arrived, dispatch]);

  const addFx = (items: Omit<Fx, "id">[], ttl = 1100) => {
    const made = items.map((f) => ({ ...f, id: ++fxId }));
    setFx((cur) => [...cur, ...made]);
    window.setTimeout(() => setFx((cur) => cur.filter((f) => !made.includes(f))), ttl);
  };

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

  // ---------- Food on the sill: double-tap to toss it in ----------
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
    const from = (r.width < r.height ? SILL_NARROW : SILL)[flying.slot];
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
      const p = PEBBLE_SPOTS[s.slot];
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
  const t = timeOfDay(state.clock);
  const stage = growthStage(state.growth);
  const bed = narrow ? BED_NARROW : BED;
  const bedSize = narrow ? { width: "38cqmin", height: "19cqmin" } : { width: "44cqmin", height: "22cqmin" };
  const main = state.rockSpot === "bed" && narrow ? { ...SPOTS.bed, x: BED_NARROW.x } : SPOTS[state.rockSpot];
  const mainZ = state.rockSpot === "bed" ? Math.round(BED.y * 2) - 2 : Math.round(main.y * 2);
  const dryness = state.hibernating ? 0 : Math.max(0, (20 - state.meters.water) / 20);
  const asleep = state.sleep === "asleep";
  const hatched = state.siblings.filter((s) => s.phase === "hatched");
  const bedGlow = 0.12 + state.skills.sleep * 0.6;
  const dropped = state.food.find((f) => f.phase === "dropped");
  const decorations = state.keepsakes.slice(-5);

  // Hit boxes in stage % (x center, y feet), so siblings never land on Pebble or the water dish.
  const cq = size.w ? Math.min(size.w, size.h) / 100 : 0;
  const footBox = (p: Pt, wPx: number, hPx: number): Box => {
    const w = (wPx / size.w) * 100;
    const h = (hPx / size.h) * 100;
    return { l: p.x - w / 2, r: p.x + w / 2, t: p.y - h, b: p.y };
  };
  const placeSiblings = (): Pt[] => {
    const inBed = asleep || state.sleep === "settling";
    const preferred = hatched.map((s, i) => {
      if (inBed) return SIBLING_BED[i % 3];
      const o = SIBLING_OFFSETS[s.slot % 3];
      return { x: clampX(main.x + o.x), y: Math.max(64, Math.min(95, main.y + o.y)) };
    });
    if (!cq) return preferred;
    const sibW = SIB_W * cq;
    const sibH = sibW * ROCK_RATIO;
    const half = ((sibW / size.w) * 100) / 2;
    const blocked: Box[] = [
      footBox(main, MAIN_W * cq, MAIN_W * cq * ROCK_RATIO),
      footBox(DISH, Math.max(DISH_SIZE.min, DISH_SIZE.w * cq), Math.max(DISH_SIZE.min, DISH_SIZE.h * cq)),
    ];
    return preferred.map((want) => {
      let best = want;
      let bestHit = Infinity;
      for (const n of SIB_NUDGES) {
        const p = { x: Math.max(3 + half, Math.min(78 - half, want.x + n.x)), y: Math.max(56, Math.min(96, want.y + n.y)) };
        const box = footBox(p, sibW, sibH);
        const hit = blocked.reduce((sum, b) => sum + overlap(box, b), 0);
        if (hit < bestHit) {
          best = p;
          bestHit = hit;
        }
        if (hit === 0) break;
      }
      blocked.push(footBox(best, sibW, sibH));
      return best;
    });
  };
  const siblingSpots = placeSiblings();

  return (
    <div
      ref={stageRef}
      className={cn("pet-rock-scene relative w-full overflow-hidden rounded-brand border border-line bg-amber-50 select-none", "aspect-[5/6] sm:aspect-[16/10]")}
      style={{ containerType: "size", touchAction: drag ? "none" : "manipulation" }}
    >
      {/* Wall: warm paper washes */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <g filter="url(#pr-wash)">
          <rect width="100" height="100" className="fill-orange-50" />
          <ellipse cx="18" cy="16" rx="34" ry="24" className="fill-amber-100/80" />
          <ellipse cx="66" cy="12" rx="14" ry="9" className="fill-rose-100/30" />
          <path d="M0 29 Q50 26 100 29 L100 33 Q50 30 0 33 Z" className="fill-orange-200/70" />
          <rect x="0" y="96" width="100" height="4" className="fill-orange-200/80" />
        </g>
      </svg>

      {/* Window (tap for a sunbeam) */}
      <button
        type="button"
        aria-label={night ? "Window. It is night; tap the lamp for warm light." : "Window. Tap to let a sunbeam in."}
        onClick={() => dispatch({ type: "sunbeam" })}
        className="absolute rounded-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ left: "4%", top: "3%", width: "24%", height: "24%", zIndex: 2 }}
      >
        <WindowArt t={t} part={part} />
      </button>

      {/* Lamp corner (works day or night) */}
      <button
        type="button"
        aria-label="Lamp. Tap for warm light."
        onClick={() => dispatch({ type: "sunbeam" })}
        className="absolute rounded-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ left: "84%", top: "2%", width: "12%", height: "26%", minWidth: 44, minHeight: 44, zIndex: 2 }}
      >
        <LampArt lit={night || part === "dusk"} />
      </button>

      {/* Terrarium glass and floor */}
      <div className="pointer-events-none absolute" style={{ left: "3%", top: "30%", width: "75%", height: "68%", zIndex: 1 }} aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
          <g filter="url(#pr-wash)">
            <rect x="1" y="1" width="98" height="98" rx="5" className="fill-sky-100/50 stroke-sky-300/80" strokeWidth="0.9" />
            <path d="M3 22 Q50 14 97 22 L97 96 Q50 99 3 96 Z" className="fill-amber-200/80" />
            <path d="M3 22 Q50 14 97 22 L97 46 Q60 38 30 46 T3 44 Z" className="fill-lime-300/70" />
            <path d="M3 30 Q30 24 60 32 T97 30 L97 40 Q60 36 30 42 T3 40 Z" className="fill-emerald-300/50" />
            <ellipse cx="80" cy="90" rx="20" ry="7" className="fill-lime-300/70" />
            <ellipse cx="14" cy="64" rx="12" ry="5" className="fill-emerald-300/60" />
            <ellipse cx="46" cy="76" rx="30" ry="12" className="fill-amber-100/80" />
            <path d="M8 22 L30 22 L62 96 L22 96 Z" className="fill-yellow-50/40" />
          </g>
          <g className="fill-stone-400/60" filter="url(#pr-soft)">
            <ellipse cx="90" cy="60" rx="2.4" ry="1.5" />
            <ellipse cx="93" cy="63" rx="1.6" ry="1.1" />
            <ellipse cx="6" cy="84" rx="2" ry="1.3" />
            <ellipse cx="70" cy="44" rx="1.8" ry="1.1" />
          </g>
          <g className="fill-none stroke-lime-600/70" strokeWidth="0.7" strokeLinecap="round">
            <path d="M88 52 q-1 -5 -3 -7 M88 52 q0 -6 1 -8 M88 52 q1 -4 4 -6" />
            <path d="M8 56 q-1 -4 -3 -6 M8 56 q0 -5 1 -7 M8 56 q1 -4 3 -5" />
            <path d="M52 40 q-1 -4 -2 -5 M52 40 q1 -4 3 -5" />
          </g>
          <path d="M6 8 L14 8 L8 40" className="fill-white/50" />
          <path d="M90 6 L94 6 L92 20" className="fill-white/40" />
        </svg>
      </div>

      {/* Cozy corner and the rearranging cushion */}
      <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ ...at({ x: 11, y: 56 }, 3), width: "16cqmin", height: "10cqmin" }} aria-hidden>
        <svg viewBox="0 0 40 24" className="h-full w-full" filter="url(#pr-soft)">
          <path d="M2 22 Q2 4 20 2 Q38 4 38 22 Z" className="fill-violet-200/80" />
          <path d="M8 22 Q8 10 20 8 Q32 10 32 22 Z" className="fill-violet-100" />
        </svg>
      </div>
      <div
        className="pet-rock-cushion pointer-events-none absolute"
        style={{ ...at(CUSHION[state.cushion], 4), width: "10cqmin", height: "6cqmin", transform: `translate(-50%, -100%) rotate(${CUSHION[state.cushion].rotate ?? 0}deg)` }}
        aria-hidden
      >
        <svg viewBox="0 0 40 24" className="h-full w-full" filter="url(#pr-soft)">
          <rect x="2" y="4" width="36" height="16" rx="7" className="fill-rose-200" />
          <path d="M8 9 Q20 13 32 9" className="fill-none stroke-rose-300" strokeWidth="1.5" />
          {state.cushion === "flipped" ? <circle cx="20" cy="12" r="3" className="fill-rose-300" /> : null}
        </svg>
      </div>

      {/* Keepsake decorations along the back of the terrarium */}
      {decorations.map((g, i) => {
        const p = { x: 16 + i * 9, y: 47 };
        const song = g.kind === "song" || g.kind === "sketchSong";
        return (
          <div key={g.id} className="absolute -translate-x-1/2 -translate-y-full" style={{ ...at(p, 5), width: "9cqmin", height: "7cqmin" }}>
            {song ? (
              <button
                type="button"
                aria-label="Music note keepsake. Tap to replay his song."
                onClick={() => dispatch({ type: "replaySong", seed: g.seed, kind: g.kind })}
                className="absolute top-1/2 left-1/2 min-h-tap min-w-tap -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-3 focus-visible:outline-primary"
              >
                <span className="absolute inset-0 m-auto block" style={{ width: "9cqmin", height: "7cqmin" }}>
                  <GiftArt kind={g.kind} seed={g.seed} small />
                </span>
              </button>
            ) : (
              <GiftArt kind={g.kind} seed={g.seed} small />
            )}
          </div>
        );
      })}

      {/* Dog bed: back layer, shimmer, then front rim above the rock */}
      <button
        type="button"
        aria-label="Dog bed. Tap to play the sleepy song."
        onClick={() => dispatch({ type: "bedTap" })}
        onPointerEnter={(e) => e.pointerType === "mouse" && bedNudge()}
        onPointerMove={(e) => e.pointerType !== "mouse" && e.buttons && bedNudge()}
        className="absolute -translate-x-1/2 -translate-y-full rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary"
        style={{ ...at(bed, Math.round(BED.y * 2) - 12), ...bedSize }}
      >
        <span
          className="pet-rock-bed-shimmer pointer-events-none absolute -inset-[12%] rounded-full bg-amber-200 blur-md"
          style={{ "--pr-glow": bedGlow } as CSSProperties}
          aria-hidden
        />
        <span className="relative block h-full w-full">
          <DogBedBack />
        </span>
      </button>
      <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ ...at(bed, Math.round(BED.y * 2) + 2), ...bedSize }} aria-hidden>
        <DogBedFront />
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
        className={cn("absolute -translate-x-1/2 -translate-y-full rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary", drag?.kind === "dish" && "opacity-40")}
        style={{ ...at(DISH), width: "22cqmin", height: "11cqmin", minWidth: 48, minHeight: 48, touchAction: "none" }}
      >
        <WaterDishArt rippling={state.anim === "sip"} />
      </button>

      {/* Dropped snack */}
      {dropped ? (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ ...at(FOOD_DROP), width: "12cqmin", height: "9cqmin" }} aria-hidden>
          <div className={cn("h-full w-full origin-bottom transition-transform duration-[1500ms]", state.anim === "bite" && "scale-[0.45]")}>
            <FoodArt kind={dropped.kind} />
          </div>
        </div>
      ) : null}
      {flying ? (
        <div ref={flyingRef} className="pointer-events-none absolute" style={{ ...at(FOOD_DROP, 250), width: "12cqmin", height: "9cqmin", marginLeft: "-6cqmin", marginTop: "-9cqmin" }} aria-hidden>
          <FoodArt kind={flying.kind} />
        </div>
      ) : null}

      {/* Dormant and hatching pebbles */}
      {state.siblings
        .filter((s) => s.phase !== "hatched")
        .map((s) => {
          const p = PEBBLE_SPOTS[s.slot % 3];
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
              style={{ ...at(p), width: "12cqmin", height: "10cqmin", minWidth: 48, minHeight: 48, touchAction: "none" }}
            >
              <span
                className="pointer-events-none absolute inset-[-30%] rounded-full bg-amber-300 blur-lg transition-opacity"
                style={{ opacity: warming === s.id ? 0.85 : s.hatch.warm ? 0.25 : 0, transitionDuration: warming === s.id ? `${WARM_MS}ms` : "300ms" }}
                aria-hidden
              />
              <span
                className={cn("relative block", s.phase === "cracking" && "pet-rock-cracking")}
                style={{ width: "9cqmin", height: "7cqmin" }}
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
                  <span key={i} className={cn("pet-rock-dot block h-2 w-2 rounded-full", d ? ["bg-amber-400", "bg-sky-400", "bg-yellow-300"][i] : "bg-stone-300/70")} style={{ animationDelay: `${i * 0.3}s` }} />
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
            style={{ ...at(p), width: "16.5cqmin", transition: "left 1.7s ease-in-out, top 1.7s ease-in-out", touchAction: "none" }}
          >
            <RockFigure
              look={{
                src: "/pet-rock/rock-watercolor.png",
                anim: s.anim === "idle" && state.hibernating ? "curl" : s.anim,
                animKey: s.animKey,
                motion: s.motion,
                walking: walking && !sleepy,
                asleep: sleepy && !state.hibernating,
                drowsy: state.sleep === "drowsy",
                hibernating: false,
                wet: false,
                dryness: 0,
                stage: "little",
                trait: null,
                outfit: state.outfits[outfitKey(s.id)],
                tint: { hue: s.hue, saturate: s.saturate },
              }}
              onAnimEnd={() => sibAnimEnd(s)}
            />
            <span className="pointer-events-none absolute -bottom-[1.6em] left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-2 text-base whitespace-nowrap text-ink-muted">{s.name}</span>
          </div>
        );
      })}

      {/* Pebble, the main rock */}
      <div
        data-pour="main"
        data-dress="main"
        role="button"
        tabIndex={0}
        aria-label={
          state.hibernating
            ? `${ROCK_NAME} is hibernating. Drag the water dish over him and tap the window or lamp for light.`
            : asleep
              ? `${ROCK_NAME} is asleep. Tap to wake him.`
              : `${ROCK_NAME}. Tap or rub to scratch. Hold, or press T, to teach a trick.`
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
        style={{ ...at(main, mainZ), width: "30cqmin", transition: `left ${MOVE_MS}ms ease-in-out, top ${MOVE_MS}ms ease-in-out`, touchAction: "none" }}
      >
        <RockFigure
          look={{
            src: mainSprite(state),
            anim: state.anim,
            animKey: state.animKey,
            motion: state.motion,
            walking,
            asleep,
            drowsy: state.sleep === "drowsy" || state.sleep === "chanting",
            hibernating: state.hibernating,
            wet: state.wet,
            dryness,
            stage,
            trait: state.trait,
            outfit: state.outfits.main,
            beats: 8,
          }}
          onAnimEnd={() => dispatch({ type: "animDone" })}
        />
        {state.hibernating ? (
          <span className="pointer-events-none absolute -bottom-[14%] left-1/2 flex -translate-x-1/2 gap-1.5" aria-hidden>
            <span className={cn("h-2.5 w-2.5 rounded-full", state.wet ? "bg-sky-400" : "bg-stone-300")} />
            <span className={cn("h-2.5 w-2.5 rounded-full", state.sunny ? "bg-yellow-300" : "bg-stone-300")} />
          </span>
        ) : null}
      </div>

      {/* Need ping bubble */}
      <NeedPing state={state} main={main} />

      {/* Sunbeam / lamp light */}
      {state.sun > 0 ? (
        <div key={state.sun} className="pet-rock-sunbeam pointer-events-none absolute inset-0" style={{ zIndex: 300 }} aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
            <defs>
              <linearGradient id="pr-beam" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className={night ? "[stop-color:var(--color-orange-200)]" : "[stop-color:var(--color-yellow-100)]"} stopOpacity="0.95" />
                <stop offset="1" className={night ? "[stop-color:var(--color-amber-300)]" : "[stop-color:var(--color-yellow-200)]"} stopOpacity="0.15" />
              </linearGradient>
            </defs>
            {night ? <path d="M84 20 L92 20 L78 100 L8 100 Z" fill="url(#pr-beam)" /> : <path d="M6 8 L28 6 L80 100 L10 100 Z" fill="url(#pr-beam)" />}
          </svg>
        </div>
      ) : null}

      {/* Day / dusk / night painted light */}
      <div className="pointer-events-none absolute inset-0 transition-opacity duration-[2000ms]" style={{ zIndex: 290, opacity: part === "day" || part === "morning" ? 1 : 0 }} aria-hidden>
        <div className="absolute -top-[20%] -left-[10%] h-[80%] w-[60%] rounded-full bg-yellow-100/25 blur-3xl" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-orange-300/25 mix-blend-multiply transition-opacity duration-[2000ms]" style={{ zIndex: 291, opacity: part === "dusk" ? 1 : 0 }} aria-hidden />
      <div className="pointer-events-none absolute inset-0 bg-indigo-900/45 mix-blend-multiply transition-opacity duration-[2000ms]" style={{ zIndex: 292, opacity: night ? 1 : 0 }} aria-hidden />
      {night ? <div className="pointer-events-none absolute top-0 right-0 h-[70%] w-[45%] rounded-full bg-amber-200/30 blur-3xl" style={{ zIndex: 293 }} aria-hidden /> : null}
      <PaperGrain className="pointer-events-none absolute inset-0 h-full w-full opacity-25 mix-blend-multiply" />

      {/* Sill outside the terrarium: snacks, pebble pouch, hat box */}
      <div className="pointer-events-none absolute rounded-l-xl" style={{ left: "79.5%", top: "33%", width: "20.5%", height: "65%", zIndex: 6 }} aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
          <g filter="url(#pr-wash)">
            <rect x="2" y="0" width="98" height="100" rx="6" className="fill-orange-100" />
            {(narrow ? [24, 48, 72] : [20, 46, 78]).map((y) => (
              <rect key={y} x="2" y={y} width="98" height="4" className="fill-orange-200/80" />
            ))}
          </g>
        </svg>
      </div>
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
            className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-lg focus-visible:outline-3 focus-visible:outline-primary"
            style={{ ...at(sillSpots[f.slot], 310), minWidth: 48, minHeight: 48, width: "14cqmin", height: "12cqmin" }}
          >
            <span key={wiggle?.id === `food-${f.id}` ? wiggle.key : 0} className={cn("block", wiggle?.id === `food-${f.id}` && "pet-rock-hint-wiggle")} style={{ width: "12cqmin", height: "9cqmin" }}>
              <FoodArt kind={f.kind} />
            </span>
          </button>
        ) : null,
      )}
      <button
        type="button"
        aria-label="Pebble pouch. Tap to see the adopt-a-baby-rock sheet."
        onClick={handlers.onOpenPouch}
        className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-lg focus-visible:outline-3 focus-visible:outline-primary"
        style={{ ...at(narrow ? POUCH_NARROW : POUCH, 310), minWidth: 48, minHeight: 48, width: "14cqmin", height: "14cqmin" }}
      >
        <PouchArt />
      </button>
      <button
        type="button"
        aria-label={handlers.drawerOpen ? "Hat box. Tap to close the outfit drawer." : "Hat box. Tap to open the outfit drawer."}
        aria-expanded={handlers.drawerOpen}
        onClick={handlers.onToggleDrawer}
        className="absolute flex -translate-x-1/2 -translate-y-full items-end justify-center rounded-lg focus-visible:outline-3 focus-visible:outline-primary"
        style={{ ...at(narrow ? HATBOX_NARROW : HATBOX, 310), minWidth: 48, minHeight: 48, width: "17cqmin", height: "17cqmin" }}
      >
        <HatBoxArt open={handlers.drawerOpen} />
      </button>

      {/* Outfit drawer (slides up from the hat box) */}
      {handlers.drawerOpen ? (
        <div className="pet-rock-pop absolute top-[2%] right-[1.5%] rounded-2xl border border-orange-200 bg-orange-50/95 p-2 shadow-md" style={{ zIndex: 330, width: "min(60%, 330px)" }}>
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
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 -rotate-[25deg]" style={{ ...at(drag, 400), width: "22cqmin", height: "11cqmin" }} aria-hidden>
          <WaterDishArt rippling={false} />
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

      {children}
    </div>
  );
}

function NeedPing({ state, main }: { state: State; main: Pt }) {
  if (state.hibernating || state.sleep === "asleep" || state.giftOpen) return null;
  const low = (["water", "food", "scratches"] as const).filter((n) => state.meters[n] < NEED_AT).sort((a, b) => state.meters[a] - state.meters[b])[0];
  if (!low) return null;
  const copy = { water: "Thirsty", food: "Hungry", scratches: "Itchy" }[low];
  return (
    <div
      className="pet-rock-pop pointer-events-none absolute -translate-x-1/2 rounded-full border border-orange-200 bg-white/90 px-3 py-1 text-base font-semibold whitespace-nowrap text-ink shadow-sm"
      style={{ left: `${main.x}%`, top: `calc(${main.y}% - 36cqmin)`, zIndex: 320, transition: `left ${MOVE_MS}ms ease-in-out, top ${MOVE_MS}ms ease-in-out` }}
      role="status"
    >
      {copy}
    </div>
  );
}

function WindowArt({ t, part }: { t: number; part: ReturnType<typeof dayPart> }) {
  const sky = { morning: "fill-amber-100", day: "fill-sky-200", dusk: "fill-orange-200", night: "fill-indigo-900" }[part];
  const sun = part === "night" ? null : { cx: 20 + ((t % 0.625) / 0.625) * 60, cy: 40 - Math.sin(((t % 0.625) / 0.625) * Math.PI) * 26 };
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
      <g filter="url(#pr-wash)">
        <rect x="4" y="4" width="92" height="92" rx="6" className="fill-orange-100" />
        <rect x="11" y="11" width="78" height="78" rx="3" className={cn(sky, "transition-colors duration-[2000ms]")} />
        {part === "dusk" ? <rect x="11" y="55" width="78" height="34" className="fill-rose-200/70" /> : null}
        {sun ? <circle cx={sun.cx} cy={sun.cy + 20} r="9" className={part === "dusk" ? "fill-orange-300" : "fill-yellow-200"} /> : null}
        {part === "night" ? (
          <>
            <circle cx="66" cy="32" r="9" className="fill-amber-50" />
            <circle cx="71" cy="29" r="8" className="fill-indigo-900" />
            {[
              [24, 24],
              [38, 40],
              [30, 62],
              [52, 22],
              [78, 58],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" className="fill-amber-50" />
            ))}
          </>
        ) : (
          <>
            <ellipse cx="34" cy="70" rx="16" ry="5" className="fill-white/80" />
            <ellipse cx="70" cy="76" rx="12" ry="4" className="fill-white/70" />
          </>
        )}
        <rect x="48" y="11" width="4" height="78" className="fill-orange-100" />
        <rect x="11" y="48" width="78" height="4" className="fill-orange-100" />
        <path d="M6 6 Q20 14 16 50 Q12 80 6 94 Z" className="fill-rose-200/80" />
        <path d="M94 6 Q80 14 84 50 Q88 80 94 94 Z" className="fill-rose-200/80" />
      </g>
    </svg>
  );
}

function LampArt({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 40 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-hidden>
      {lit ? <ellipse cx="20" cy="38" rx="26" ry="30" className="fill-amber-200/60" filter="url(#pr-soft)" /> : null}
      <g filter="url(#pr-soft)">
        <path d="M20 0 L20 20" className="stroke-stone-400" strokeWidth="1.2" />
        <path d="M6 40 Q8 22 20 20 Q32 22 34 40 Z" className={lit ? "fill-amber-200" : "fill-teal-200"} />
        <ellipse cx="20" cy="41" rx="6" ry="3" className={lit ? "fill-yellow-100" : "fill-stone-100"} />
      </g>
    </svg>
  );
}
