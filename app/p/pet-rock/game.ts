// All state is local and illustrative. It is saved to this browser's localStorage only; nothing is sent anywhere.

import { isSlotId, nextFreeSlot, slotsByFillOrder, type SlotId } from "./slots";

export const ROCK_NAME = "Pebble";
export type { SlotId };

/** Main art: transparent cutouts of the painted watercolor rock, all aligned to one canvas. */
export const SPRITE_W = 480;
export const SPRITE_H = 590;
export const ROCK_SRC = "/pet-rock/rock-watercolor.png";
/** Turnaround views (facing right). Mirror in CSS for left. */
export const ROCK_SIDE_SRC = "/pet-rock/rock-watercolor-side.png";
export const ROCK_SIDE_STEP_SRC = "/pet-rock/rock-watercolor-sidestep.png";
export const ROCK_THREE_Q_SRC = "/pet-rock/rock-watercolor-34.png";
export const ROCK_BACK_SRC = "/pet-rock/rock-watercolor-back.png";
export type RockFacing = "front" | "side" | "threeQuarter" | "back";
/** Fallbacks if the watercolor sprite can't load: the clay photo (with its idle loop) and the hand-drawn SVG. */
export const CLAY_SRC = "/pet-rock/rock-clay.png";
export const CLAY_IDLE_VIDEO_SRC = "/pet-rock/rock-clay-idle.mp4";
export const SVG_FALLBACK_SRC = "/pet-rock/rock-clay.svg";

export type Need = "water" | "food" | "scratches";
export type Anim =
  | "idle"
  | "bounce"
  | "scratch"
  | "try"
  | "cheer"
  | "shrug"
  | "puzzled"
  | "bite"
  | "sip"
  | "nuzzle"
  | "stretch"
  | "proud"
  | "bop"
  | "trick"
  | "fumble"
  | "curl";
export type Motion = "spin" | "hop" | "wave" | "roll" | "bow";
export type Sleep = "awake" | "drowsy" | "chanting" | "settling" | "asleep";
export type RockSpot = "home" | "partway" | "bed" | "water" | "food" | "gift" | "front" | "wanderA" | "wanderB";
export type SleepLevel = "low" | "mid" | "high";
export type CushionSpot = "start" | "target" | "wall" | "flipped" | "middle";
export type FailSpot = Exclude<CushionSpot, "start" | "target">;
export type Stage = "baby" | "little" | "grown";
export type Trait = "antlers" | "fur" | "horns" | "flower";
export type FoodKind = "pebble" | "moss";
export type GiftKind =
  | "rock"
  | "flower"
  | "bouquet"
  | "sandArt"
  | "sketch"
  | "song"
  | "sketchSong"
  | "show"
  | "eggPebble";
export type OutfitId = "beanie" | "scarf" | "crown" | "bowtie" | "hood" | "glasses";
export type OutfitSlot = "head" | "neck";
/** "main" for Pebble, or a sibling id. */
export type RockId = "main" | number;

export const TRAITS: Trait[] = ["antlers", "fur", "horns", "flower"];
/** Traits that have a painted sprite. "flower" is code-drawn only. */
export const PAINTED_TRAITS: Trait[] = ["antlers", "fur", "horns"];
export const traitSprite = (trait: Trait) => `/pet-rock/rock-watercolor-${trait}.png`;

export type LogEntry = { id: number; day: number; text: string; kind: "note" | "tried" | "learned" };
export type SkillProgress = { progress: number; tries: number; successes: number };
export type Trick = { name: string; motion: Motion; progress: number; tries: number; successes: number };
export type Skills = { sleep: number; feeding: number; water: number; scratch: number; tricks: number };
export type FoodItem = { id: number; kind: FoodKind; slot: number; phase: "shelf" | "flying" | "dropped" | "eaten"; respawnIn: number };
export type Gift = { id: number; kind: GiftKind; seed: number; day: number };
export type Task =
  | { kind: "eat"; foodId: number }
  | { kind: "drink" }
  | { kind: "sleep" }
  | { kind: "gift" }
  | { kind: "greet" };
export type Sibling = {
  id: number;
  name: string;
  hue: number;
  saturate: number;
  phase: "dormant" | "cracking" | "hatched";
  hatch: { warm: boolean; water: boolean; sun: boolean };
  /** Named home slot (A/B/C). Saved and restored across reloads. */
  slotId: SlotId;
  tricks: Trick[];
  anim: Anim;
  animKey: number;
  motion: Motion | null;
};
export type Outfit = { head?: OutfitId; neck?: OutfitId };

export type State = {
  version: 3;
  meters: Record<Need, number>;
  anim: Anim;
  animKey: number;
  motion: Motion | null;
  cushion: CushionSpot;
  teaching: boolean;
  skillPicked: boolean;
  skill: SkillProgress;
  status: string;
  cared: Record<Need, boolean>;
  log: LogEntry[];
  nextId: number;
  day: number;
  /** Game days elapsed; the fractional part is the time of day (0 = 6am). */
  clock: number;
  sleep: Sleep;
  drowsyUntil: number;
  asleepAt: number;
  wanderTick: number;
  rockSpot: RockSpot;
  task: Task | null;
  skills: Skills;
  tricks: Trick[];
  lesson: "rearrange" | string;
  growth: number;
  trait: Trait | null;
  dryFor: number;
  hibernating: boolean;
  wet: boolean;
  sunny: boolean;
  food: FoodItem[];
  keepsakes: Gift[];
  newKinds: GiftKind[];
  pendingGift: Gift | null;
  giftOpen: Gift | null;
  showQueue: Motion[];
  siblings: Sibling[];
  outfits: Record<string, Outfit>;
  lastSeen: number;
  chant: { nonce: number; soft: boolean };
  song: { nonce: number; seed: number };
  sun: number;
  pour: number;
  learnPulse: number;
};

export const NEEDS: Need[] = ["water", "food", "scratches"];

/** A meter under this value makes the rock ping you. */
export const NEED_AT = 45;
const CARE_BOOST = 45;
export const SCRATCH_TAP = 25;
export const SCRATCH_RUB = 10;
/** Points lost per one-second tick. Water starts at 62 and crosses 45 after about 10 seconds. */
const DECAY: Record<Need, number> = { water: 1.8, food: 0.9, scratches: 1.2 };

/** One game day is 4 real minutes at normal speed. */
export const DAY_SECONDS = 240;
const START_CLOCK = 0.12;
const NIGHT_START = 0.625;
const NIGHT_END = 0.97;
/** Seconds water must sit at zero before he hibernates. */
export const HIBERNATE_AFTER = 20;
/** Real time away before a "while you were away" gift is rolled. */
export const AWAY_MS = 2 * 60 * 1000;
export const MAX_SIBLINGS = 3;

export const timeOfDay = (clock: number) => clock - Math.floor(clock);
export const isNightAt = (clock: number) => {
  const t = timeOfDay(clock);
  return t >= NIGHT_START && t < NIGHT_END;
};
export function dayPart(clock: number): "morning" | "day" | "dusk" | "night" {
  const t = timeOfDay(clock);
  if (t >= NIGHT_END || t < 0.12) return "morning";
  if (t < 0.5) return "day";
  if (t < NIGHT_START) return "dusk";
  return "night";
}

export function sleepLevel(value: number): SleepLevel {
  if (value >= 0.7) return "high";
  if (value >= 0.34) return "mid";
  return "low";
}

export function growthStage(growth: number): Stage {
  if (growth >= 0.67) return "grown";
  if (growth >= 0.34) return "little";
  return "baby";
}

const LEVEL_STEPS = [0.12, 0.3, 0.5, 0.7];
export function smartsScore(state: Pick<State, "skills" | "siblings">) {
  const s = state.skills;
  const hatched = state.siblings.filter((b) => b.phase === "hatched").length;
  return (s.sleep + s.feeding + s.water + s.scratch + s.tricks) / 5 + 0.04 * hatched;
}
export function smartsLevel(state: Pick<State, "skills" | "siblings">) {
  const score = smartsScore(state);
  return 1 + LEVEL_STEPS.filter((step) => score >= step).length;
}
/** Skill value that lands exactly in a level; used by the dev level param. */
export const levelSkillValue = (level: number) => [0, 0.2, 0.4, 0.6, 0.85][Math.max(1, Math.min(5, level)) - 1];

export const needCopy: Record<Need, { label: string; ping: string; hint: string; firstLesson: string }> = {
  water: { label: "Water", ping: "Thirsty", hint: "Tap the water dish", firstLesson: "learned that water is nice" },
  food: { label: "Food", ping: "Hungry", hint: "Double-tap a snack on the table", firstLesson: "learned that pebble snacks are tasty" },
  scratches: { label: "Scratches", ping: "Itchy", hint: `Tap or rub ${ROCK_NAME}`, firstLesson: "learned that scratches feel good" },
};

export const GIFT_TIER: Record<GiftKind, number> = {
  rock: 1,
  flower: 1,
  eggPebble: 1,
  bouquet: 2,
  sandArt: 2,
  sketch: 3,
  song: 4,
  sketchSong: 5,
  show: 5,
};
export const KEEPSAKE_KINDS: GiftKind[] = ["rock", "flower", "bouquet", "sandArt", "sketch", "song", "sketchSong", "show"];
export const giftCopy: Record<GiftKind, { away: string; title: string }> = {
  rock: { away: "he found you a little rock", title: "A little rock" },
  flower: { away: "he picked you a flower", title: "A flower" },
  bouquet: { away: "he made you a little bouquet", title: "A little bouquet" },
  sandArt: { away: "he made a piece of sand art", title: "Sand art" },
  sketch: { away: "he drew you a sketch", title: "A sketch" },
  song: { away: "he made up a little song for you", title: "A little song" },
  sketchSong: { away: "he drew you a sketch and wrote a song for it", title: "A sketch and a song" },
  show: { away: "he rehearsed a little show for you", title: "A little show" },
  eggPebble: { away: "he found a sleepy baby pebble", title: "A baby pebble" },
};

export const OUTFITS: Record<OutfitId, { label: string; slot: OutfitSlot }> = {
  beanie: { label: "Knit beanie", slot: "head" },
  crown: { label: "Flower crown", slot: "head" },
  hood: { label: "Raincoat hood", slot: "head" },
  scarf: { label: "Tiny scarf", slot: "neck" },
  bowtie: { label: "Bow tie", slot: "neck" },
  glasses: { label: "Round glasses", slot: "neck" },
};
export const OUTFIT_IDS = Object.keys(OUTFITS) as OutfitId[];

const SIBLING_NAMES = ["Pip", "Mossy", "Bean", "Dot", "Nib", "Sprout", "Puddle", "Tumble", "Fig", "Button"];

const failCopy: Record<FailSpot, string> = {
  wall: `${ROCK_NAME} pushed the cushion the wrong way. Bonk, into the glass.`,
  flipped: `${ROCK_NAME} flipped the cushion upside down and looked very proud.`,
  middle: `${ROCK_NAME} dragged the cushion to the middle of the terrarium and sat on it.`,
};

export function initialState(now = 0): State {
  return {
    version: 3,
    meters: { water: 62, food: 88, scratches: 80 },
    anim: "idle",
    animKey: 0,
    motion: null,
    cushion: "start",
    teaching: false,
    skillPicked: false,
    skill: { progress: 0, tries: 0, successes: 0 },
    status: `${ROCK_NAME} is breathing softly in the sun.`,
    cared: { water: false, food: false, scratches: false },
    log: [{ id: 0, day: 1, text: "woke up in a new terrarium. Knows nothing yet.", kind: "note" }],
    nextId: 1,
    day: 1,
    clock: START_CLOCK,
    sleep: "awake",
    drowsyUntil: 0,
    asleepAt: 0,
    wanderTick: 0,
    rockSpot: "home",
    task: null,
    skills: { sleep: 0, feeding: 0, water: 0, scratch: 0, tricks: 0 },
    tricks: [],
    lesson: "rearrange",
    growth: 0,
    trait: null,
    dryFor: 0,
    hibernating: false,
    wet: false,
    sunny: false,
    food: [
      { id: 1, kind: "pebble", slot: 0, phase: "shelf", respawnIn: 0 },
      { id: 2, kind: "moss", slot: 1, phase: "shelf", respawnIn: 0 },
      { id: 3, kind: "pebble", slot: 2, phase: "shelf", respawnIn: 0 },
    ],
    keepsakes: [],
    newKinds: [],
    pendingGift: null,
    giftOpen: null,
    showQueue: [],
    siblings: [],
    outfits: {},
    lastSeen: now,
    chant: { nonce: 0, soft: false },
    song: { nonce: 0, seed: 0 },
    sun: 0,
    pour: 0,
    learnPulse: 0,
  };
}

export type DevPatch = {
  time?: number;
  sleepSkill?: number;
  growth?: number;
  trait?: Trait;
  level?: number;
  dry?: boolean;
  hibernate?: boolean;
  siblings?: { dormant: number; hatched: Array<{ name: string; hue: number; saturate: number }> };
  tricks?: string[];
};

export type Action =
  | { type: "tick"; now: number; speed: number }
  | { type: "scratch"; amount: number; target: RockId }
  /** Happy wiggle after a moss lead — visual only, does not fill the scratch meter. */
  | { type: "happyWiggle" }
  | { type: "bedTap"; nudge?: boolean }
  | { type: "chantEnd"; nonce: number }
  | { type: "wake" }
  | { type: "arrive"; spot: RockSpot }
  | { type: "animDone" }
  | { type: "dishTap" }
  | { type: "pour"; target: RockId }
  | { type: "sunbeam" }
  | { type: "pickFood"; id: number }
  | { type: "dropFood"; id: number }
  | { type: "foodBlocked"; id: number }
  | { type: "pickSkill" }
  | { type: "teachStart" }
  | { type: "teachResult"; success: boolean; gain: number; failSpot: FailSpot }
  | { type: "trickAttempt"; name: string; motion: Motion; success: boolean; gain: number }
  | { type: "performTrick"; name: string }
  | { type: "siblingDemo"; siblingId: number; trick: string }
  | { type: "siblingAttempt"; siblingId: number; trick: string; success: boolean; gain: number }
  | { type: "siblingAnimDone"; siblingId: number }
  | { type: "warmPebble"; siblingId: number }
  | { type: "hatched"; siblingId: number }
  | { type: "adopt"; name: string; hue: number; saturate: number }
  | { type: "awayGift"; gift: Omit<Gift, "id" | "day"> }
  | { type: "openGift" }
  | { type: "closeGift"; name: string; hue: number; saturate: number }
  | { type: "replaySong"; seed: number; kind: GiftKind }
  | { type: "seenKind"; kind: GiftKind }
  | { type: "dress"; target: RockId; item: OutfitId }
  | { type: "undress"; target: RockId; item: OutfitId }
  | { type: "setTrait"; trait: Trait }
  | { type: "dev"; patch: DevPatch }
  | { type: "load"; saved: State; now: number }
  | { type: "reset"; now: number; trait: Trait | null };

function addLog(state: State, text: string, kind: LogEntry["kind"]): Pick<State, "log" | "nextId"> {
  return { log: [{ id: state.nextId, day: state.day, text, kind }, ...state.log].slice(0, 40), nextId: state.nextId + 1 };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, Math.round(v * 1000) / 1000));
export const outfitKey = (id: RockId) => String(id);

function trickSkillValue(state: State) {
  const fromTricks = state.tricks.reduce((sum, t) => sum + t.progress, 0);
  return clamp01((state.skill.progress / 100 + fromTricks) / 3);
}

/** Apply a skill change and log any smarts level-up. */
function nudgeSkills(state: State, patch: Partial<Skills>): State {
  const before = smartsLevel(state);
  const next: State = { ...state, skills: { ...state.skills, ...patch } };
  next.skills.tricks = Math.max(next.skills.tricks, trickSkillValue(next));
  const after = smartsLevel(next);
  if (after > before) {
    return { ...next, ...addLog(next, `got a little smarter (level ${after} of 5).`, "learned") };
  }
  return next;
}

function addGrowth(state: State, amount: number): State {
  const before = growthStage(state.growth);
  const growth = clamp01(state.growth + amount);
  const after = growthStage(growth);
  const next = { ...state, growth };
  if (after === before) return next;
  const trait = state.trait;
  const sprout =
    trait && after === "little" ? ` A tiny bit of ${traitName(trait)} is sprouting.` : trait && after === "grown" ? ` Full ${traitName(trait)} now!` : "";
  return { ...next, ...addLog(next, `grew into a ${after} rock.${sprout}`, "learned") };
}

export function traitName(trait: Trait) {
  return { antlers: "antlers", fur: "fluffy fur tufts", horns: "little horns", flower: "a flower sprout" }[trait];
}

function goHome(state: State): Pick<State, "task" | "rockSpot"> {
  if (state.sleep === "drowsy") return { task: null, rockSpot: state.wanderTick % 8 < 4 ? "wanderA" : "wanderB" };
  return { task: null, rockSpot: "home" };
}

function startNight(state: State): State {
  const level = sleepLevel(state.skills.sleep);
  if (level === "high") {
    return {
      ...state,
      sleep: "settling",
      task: { kind: "sleep" },
      rockSpot: "bed",
      anim: "idle",
      status: `Night falls. ${ROCK_NAME} heads straight for the dog bed.`,
    };
  }
  const waitDays = (1 - state.skills.sleep) * 0.07;
  return {
    ...state,
    sleep: "drowsy",
    drowsyUntil: state.clock + waitDays,
    rockSpot: "wanderA",
    anim: "idle",
    status:
      level === "mid"
        ? `Night falls. ${ROCK_NAME} yawns and keeps glancing at the bed.`
        : `Night falls. ${ROCK_NAME} looks sleepy and wanders around, not sure what to do.`,
  };
}

function morning(state: State): State {
  const restedFully = state.sleep === "asleep" && state.clock - state.asleepAt >= 0.2;
  let next: State = {
    ...state,
    day: state.day + 1,
    sleep: "awake",
    task: null,
    rockSpot: "home",
    anim: state.hibernating ? state.anim : "stretch",
    animKey: state.animKey + 1,
    status: restedFully ? `Morning! ${ROCK_NAME} slept the whole night and wakes up a little bigger.` : `Morning light. ${ROCK_NAME} wakes up and stretches.`,
  };
  if (restedFully) next = addGrowth(next, 0.2);
  return next;
}

function hatchCheck(state: State, siblingId: number): State {
  return {
    ...state,
    siblings: state.siblings.map((s) =>
      s.id === siblingId && s.phase === "dormant" && s.hatch.warm && s.hatch.water && s.hatch.sun
        ? { ...s, phase: "cracking", anim: "scratch", animKey: s.animKey + 1 }
        : s,
    ),
  };
}

function wakeCheck(state: State): State {
  if (!state.hibernating || !state.wet || !state.sunny) return state;
  return {
    ...state,
    hibernating: false,
    wet: false,
    sunny: false,
    dryFor: 0,
    meters: { ...state.meters, water: 50 },
    anim: "stretch",
    animKey: state.animKey + 1,
    status: `${ROCK_NAME} uncurls with a big stretch and a happy wiggle. Welcome back!`,
    ...addLog(state, "woke up from hibernation after a drink and some sunshine.", "note"),
  };
}

function newSibling(state: State, name: string, hue: number, saturate: number): Sibling {
  const slotId = nextFreeSlot(state.siblings.map((s) => s.slotId));
  return {
    id: state.nextId + 100,
    name: name || (SIBLING_NAMES.find((n) => !state.siblings.some((s) => s.name === n)) ?? SIBLING_NAMES[0]),
    hue,
    saturate,
    phase: "dormant",
    hatch: { warm: false, water: false, sun: false },
    slotId,
    tricks: [],
    anim: "idle",
    animKey: 0,
    motion: null,
  };
}

/**
 * Normalize siblings from a save: keep valid unique slotIds, otherwise assign by fill order.
 * Drops legacy numeric `slot` / pixel / percent position fields.
 */
export function migrateSiblings(raw: unknown[]): Sibling[] {
  const list = (Array.isArray(raw) ? raw : []).map((entry) => {
    const b = { ...(entry as Record<string, unknown>) };
    delete b.slot;
    delete b.x;
    delete b.y;
    delete b.pos;
    return b as unknown as Sibling;
  });
  const used = new Set<SlotId>();
  let unique = true;
  for (const b of list) {
    if (!isSlotId(b.slotId) || used.has(b.slotId)) {
      unique = false;
      break;
    }
    used.add(b.slotId);
  }
  if (unique) return list.map((b) => ({ ...b, slotId: b.slotId as SlotId }));
  const order = slotsByFillOrder(list.length);
  return list.map((b, i) => ({ ...b, slotId: order[i]! }));
}

function updateSibling(state: State, id: number, fn: (s: Sibling) => Sibling): State {
  return { ...state, siblings: state.siblings.map((s) => (s.id === id ? fn(s) : s)) };
}

function trickAfter(trick: Trick | undefined, name: string, motion: Motion, success: boolean, gain: number): Trick {
  const base = trick ?? { name, motion, progress: 0, tries: 0, successes: 0 };
  return {
    ...base,
    tries: base.tries + 1,
    successes: base.successes + (success ? 1 : 0),
    progress: clamp01(base.progress + gain + (success ? 0.06 : 0)),
  };
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "tick": {
      const prevClock = state.clock;
      const clock = prevClock + action.speed / DAY_SECONDS;
      let next: State = { ...state, clock, lastSeen: action.now };

      if (!state.hibernating) {
        const meters = { ...state.meters };
        for (const need of NEEDS) meters[need] = Math.max(0, meters[need] - DECAY[need] * (state.sleep === "asleep" ? 0.5 : 1));
        next.meters = meters;
        next.dryFor = meters.water <= 0 ? state.dryFor + 1 : 0;
        if (next.dryFor >= HIBERNATE_AFTER) {
          next = {
            ...next,
            hibernating: true,
            wet: false,
            sunny: false,
            sleep: "awake",
            task: null,
            teaching: false,
            anim: "curl",
            animKey: next.animKey + 1,
            status: `${ROCK_NAME} got too dry and curled up into a plain little rock to hibernate. Some water and sunlight will wake him.`,
            ...addLog(next, "curled up to hibernate when the water ran out.", "note"),
          };
        }
      }

      next.food = state.food.map((f) =>
        f.phase === "eaten" ? (f.respawnIn <= 1 ? { ...f, phase: "shelf", respawnIn: 0 } : { ...f, respawnIn: f.respawnIn - 1 }) : f,
      );

      const wasNight = isNightAt(prevClock);
      const nowNight = isNightAt(clock);
      if (!next.hibernating) {
        if (!wasNight && nowNight && next.sleep === "awake" && !next.task && !next.giftOpen && !next.teaching) {
          next = startNight(next);
        } else if (wasNight && !nowNight && next.sleep !== "awake") {
          next = morning(next);
        } else if (wasNight && !nowNight) {
          next = { ...next, day: next.day + 1 };
        }
      } else if (wasNight && !nowNight) {
        next = { ...next, day: next.day + 1 };
      }

      if (next.sleep === "drowsy") {
        const wanderTick = next.wanderTick + 1;
        next = { ...next, wanderTick };
        if (clock >= next.drowsyUntil) {
          next = { ...next, sleep: "settling", task: { kind: "sleep" }, rockSpot: "bed", status: `${ROCK_NAME} finally waddles over to the dog bed.` };
        } else if (!next.task && wanderTick % 4 === 0) {
          next = { ...next, rockSpot: next.rockSpot === "wanderA" ? "wanderB" : "wanderA" };
        }
      }
      return next;
    }

    case "scratch": {
      if (action.target !== "main") {
        return updateSibling(state, action.target, (s) => (s.phase === "hatched" ? { ...s, anim: "scratch", animKey: s.animKey + 1 } : s));
      }
      if (state.hibernating) {
        return { ...state, status: `${ROCK_NAME} is hibernating. Pour some water on him and bring him some sunlight.` };
      }
      if (state.sleep === "asleep") return reducer(state, { type: "wake" });
      const firstTime = !state.cared.scratches;
      const next = nudgeSkills(state, { scratch: clamp01(state.skills.scratch + 0.02) });
      return {
        ...next,
        meters: { ...next.meters, scratches: Math.min(100, next.meters.scratches + action.amount) },
        anim: state.task || state.giftOpen ? next.anim : "scratch",
        animKey: next.animKey + 1,
        status: `${ROCK_NAME} wiggles all over. That was the spot.`,
        cared: { ...next.cared, scratches: true },
        ...(firstTime ? addLog(next, needCopy.scratches.firstLesson, "learned") : {}),
      };
    }

    case "happyWiggle": {
      if (state.hibernating || state.sleep === "asleep" || state.giftOpen || state.task) return state;
      return {
        ...state,
        anim: "cheer",
        motion: null,
        animKey: state.animKey + 1,
        status: `${ROCK_NAME} does a little happy wiggle.`,
      };
    }

    case "bedTap": {
      if (state.sleep === "asleep" || state.sleep === "settling" || state.teaching || state.hibernating || state.giftOpen || (state.task && state.task.kind !== "sleep")) {
        return state;
      }
      if (action.nudge && state.sleep !== "chanting") return state;
      const before = sleepLevel(state.skills.sleep);
      let next = nudgeSkills(state, { sleep: clamp01(state.skills.sleep + (action.nudge ? 0.05 : 0.1)) });
      const level = sleepLevel(next.skills.sleep);
      if (state.skills.sleep === 0) next = { ...next, ...addLog(next, "heard the sleepy song and stared at the bed, puzzled.", "tried") };
      else if (level !== before && level === "mid") next = { ...next, ...addLog(next, "started to connect the bed with the sleepy song.", "tried") };
      else if (level !== before && level === "high") next = { ...next, ...addLog(next, "learned that the bed means sleep.", "learned") };
      next = { ...next, learnPulse: next.learnPulse + 1 };
      if (level === "high") {
        return {
          ...next,
          sleep: "settling",
          task: { kind: "sleep" },
          rockSpot: "bed",
          anim: "idle",
          motion: null,
          status: `${ROCK_NAME} hears the bed's cue and waddles over to nuzzle in by himself.`,
        };
      }
      const startChant = state.sleep !== "chanting";
      // Always retarget puzzled + bump animKey so a just-finished bop (music note) can't
      // leave him without .pet-rock-puzzled — RockFigure restarts the one-shot on animKey.
      return {
        ...next,
        sleep: "chanting",
        rockSpot: level === "mid" ? "partway" : state.sleep === "drowsy" ? state.rockSpot : "home",
        anim: "puzzled",
        motion: null,
        animKey: next.animKey + 1,
        chant: startChant ? { nonce: next.chant.nonce + 1, soft: isNightAt(next.clock) } : next.chant,
        status: level === "mid" ? `${ROCK_NAME} waddles partway to the bed, then stops. Is that… for me?` : `${ROCK_NAME} stares at the bed, puzzled.`,
      };
    }

    case "chantEnd": {
      if (state.sleep !== "chanting" || action.nonce !== state.chant.nonce) return state;
      if (isNightAt(state.clock)) {
        return { ...state, sleep: "drowsy", rockSpot: "wanderA", anim: "idle", status: `The song fades. ${ROCK_NAME} yawns.` };
      }
      return { ...state, sleep: "awake", rockSpot: "home", anim: "idle", status: `The song fades. ${ROCK_NAME} shrugs and wanders back.` };
    }

    case "wake": {
      if (state.sleep !== "asleep") return state;
      const night = isNightAt(state.clock);
      return {
        ...state,
        sleep: night ? "drowsy" : "awake",
        drowsyUntil: state.clock + 0.03,
        rockSpot: night ? "wanderA" : "home",
        anim: "stretch",
        animKey: state.animKey + 1,
        status: night ? `${ROCK_NAME} blinks awake, still sleepy. Tap again to scratch.` : `${ROCK_NAME} wakes up, stretches, and waddles back. Tap again to scratch.`,
      };
    }

    case "arrive": {
      if (action.spot !== state.rockSpot || !state.task) return state;
      if (state.anim === "bite" || state.anim === "sip" || state.anim === "nuzzle" || state.anim === "proud") return state;
      if (state.task.kind === "gift" && (state.anim === "trick" || state.anim === "bop")) return state;
      if (state.task.kind === "greet" && state.anim === "trick") return state;
      const t = state.task;
      if (t.kind === "eat" && action.spot === "food") return { ...state, anim: "bite", animKey: state.animKey + 1, status: `${ROCK_NAME} takes a bite. Munch, munch.` };
      if (t.kind === "drink" && action.spot === "water") return { ...state, anim: "sip", animKey: state.animKey + 1, status: `${ROCK_NAME} sips from the dish. Little ripples.` };
      if (t.kind === "sleep" && action.spot === "bed") return { ...state, anim: "nuzzle", animKey: state.animKey + 1, status: `${ROCK_NAME} nuzzles into the dog bed and burrows down low.` };
      if (t.kind === "gift" && action.spot === "gift") return { ...state, anim: "proud", animKey: state.animKey + 1 };
      if (t.kind === "greet" && action.spot === "front") {
        return {
          ...state,
          anim: "trick",
          motion: "wave",
          animKey: state.animKey + 1,
          status: `${ROCK_NAME} waves a stubby arm. Welcome back!`,
        };
      }
      return state;
    }

    case "animDone": {
      const a = state.anim;
      if (a === "bite" && state.task?.kind === "eat") {
        const id = state.task.foodId;
        const firstTime = !state.cared.food;
        let next: State = {
          ...state,
          food: state.food.map((f) => (f.id === id ? { ...f, phase: "eaten", respawnIn: 25 } : f)),
          meters: { ...state.meters, food: Math.min(100, state.meters.food + CARE_BOOST) },
          cared: { ...state.cared, food: true },
          anim: "idle",
          status: `${ROCK_NAME} finishes the snack. All gone.`,
          ...goHome(state),
          ...(firstTime ? addLog(state, needCopy.food.firstLesson, "learned") : {}),
        };
        next = nudgeSkills(next, { feeding: clamp01(state.skills.feeding + 0.08) });
        return addGrowth(next, 0.05);
      }
      if (a === "sip" && state.task?.kind === "drink") {
        const firstTime = !state.cared.water;
        const next: State = {
          ...state,
          meters: { ...state.meters, water: Math.min(100, state.meters.water + CARE_BOOST) },
          cared: { ...state.cared, water: true },
          anim: "idle",
          status: `${ROCK_NAME} had a good drink.`,
          ...goHome(state),
          ...(firstTime ? addLog(state, needCopy.water.firstLesson, "learned") : {}),
        };
        return nudgeSkills(next, { water: clamp01(state.skills.water + 0.08) });
      }
      if (a === "nuzzle" && state.task?.kind === "sleep") {
        return {
          ...state,
          anim: "idle",
          task: null,
          sleep: "asleep",
          asleepAt: state.clock,
          chant: { nonce: state.chant.nonce + 1, soft: true },
          status: `${ROCK_NAME} is curled up low in the dog bed. Sleep, sleep, sleep… Tap him to wake him.`,
        };
      }
      if ((a === "trick" || a === "fumble") && state.showQueue.length > 0) {
        const [motion, ...rest] = state.showQueue;
        return { ...state, anim: "trick", motion, showQueue: rest, animKey: state.animKey + 1 };
      }
      if (a === "trick" && state.task?.kind === "greet") {
        return {
          ...state,
          anim: "idle",
          motion: null,
          status: `${ROCK_NAME} settles back into the moss.`,
          ...goHome(state),
        };
      }
      if (a === "curl" || state.hibernating) return state;
      if (a === "proud") {
        const sings = state.giftOpen && (state.giftOpen.kind === "song" || state.giftOpen.kind === "sketchSong");
        if (sings) return { ...state, anim: "bop", animKey: state.animKey + 1 };
        if (state.showQueue.length === 0) return state;
        const [motion, ...rest] = state.showQueue;
        return { ...state, anim: "trick", motion, showQueue: rest, animKey: state.animKey + 1 };
      }
      return { ...state, anim: "idle", motion: a === "trick" || a === "fumble" ? null : state.motion };
    }

    case "dishTap": {
      if (state.hibernating) return { ...state, status: `Drag the water dish over ${ROCK_NAME} to pour some water on him.` };
      if (state.task || state.giftOpen || state.teaching || state.sleep === "asleep" || state.sleep === "settling") return state;
      return { ...state, task: { kind: "drink" }, rockSpot: "water", status: `${ROCK_NAME} waddles over to the water dish.` };
    }

    case "pour": {
      if (action.target === "main") {
        if (!state.hibernating) return { ...state, pour: state.pour + 1 };
        return wakeCheck({
          ...state,
          pour: state.pour + 1,
          wet: true,
          status: state.sunny ? state.status : `Splash! ${ROCK_NAME} darkens back to a wet color. Now some sunlight.`,
        });
      }
      const next = updateSibling({ ...state, pour: state.pour + 1 }, action.target, (s) =>
        s.phase === "dormant" ? { ...s, hatch: { ...s.hatch, water: true } } : s,
      );
      return hatchCheck(next, action.target);
    }

    case "sunbeam": {
      let next: State = { ...state, sun: state.sun + 1 };
      if (state.hibernating) {
        next = { ...next, sunny: true, status: state.wet ? state.status : `A warm beam lands on ${ROCK_NAME}. Now a little water.` };
        next = wakeCheck(next);
      }
      for (const s of state.siblings) {
        if (s.phase === "dormant") {
          next = updateSibling(next, s.id, (b) => ({ ...b, hatch: { ...b.hatch, sun: true } }));
          next = hatchCheck(next, s.id);
        }
      }
      return next;
    }

    case "warmPebble": {
      const next = updateSibling(state, action.siblingId, (s) => (s.phase === "dormant" ? { ...s, hatch: { ...s.hatch, warm: true } } : s));
      return hatchCheck(next, action.siblingId);
    }

    case "hatched": {
      const sib = state.siblings.find((s) => s.id === action.siblingId);
      if (!sib || sib.phase !== "cracking") return state;
      const next = updateSibling(state, action.siblingId, (s) => ({ ...s, phase: "hatched", anim: "bounce", animKey: s.animKey + 1 }));
      return { ...next, status: `A baby rock hatched! Say hi to ${sib.name}.`, ...addLog(next, `welcomed a baby sibling named ${sib.name}.`, "learned") };
    }

    case "adopt": {
      if (state.siblings.length >= MAX_SIBLINGS) return state;
      const sibling = newSibling(state, action.name, action.hue, action.saturate);
      return {
        ...state,
        nextId: state.nextId + 1,
        siblings: [...state.siblings, sibling],
        status: "A sleepy baby pebble appeared in the terrarium. Warm it, water it, and give it sunlight.",
      };
    }

    case "pickFood": {
      if (state.task || state.hibernating || state.giftOpen || state.teaching || state.sleep === "asleep" || state.sleep === "settling") return state;
      return { ...state, food: state.food.map((f) => (f.id === action.id && f.phase === "shelf" ? { ...f, phase: "flying" } : f)) };
    }
    case "dropFood": {
      const food = state.food.find((f) => f.id === action.id);
      if (!food || food.phase !== "flying") return state;
      return {
        ...state,
        food: state.food.map((f) => (f.id === action.id ? { ...f, phase: "dropped" } : f)),
        task: { kind: "eat", foodId: action.id },
        rockSpot: "food",
        status: `A snack lands in the terrarium. ${ROCK_NAME} waddles over on his hands and feet.`,
      };
    }
    case "foodBlocked":
      return { ...state, status: state.hibernating ? `${ROCK_NAME} is hibernating. Water and sunlight first.` : `${ROCK_NAME} is busy right now.` };

    case "pickSkill":
      return { ...state, skillPicked: true, lesson: "rearrange" };
    case "teachStart":
      return { ...state, teaching: true, cushion: "start", anim: "try", animKey: state.animKey + 1, lesson: "rearrange", status: `${ROCK_NAME} is thinking very hard about the cushion…` };
    case "teachResult": {
      const { skill } = state;
      const tries = skill.tries + 1;
      const successes = skill.successes + (action.success ? 1 : 0);
      const progress = Math.min(100, skill.progress + action.gain + (action.success ? 6 : 0));
      let logPatch: Partial<State> = {};
      if (action.success && successes === 1) logPatch = addLog(state, `learned to rearrange the room (got it right once, on try ${tries}).`, "learned");
      else if (action.success) logPatch = addLog(state, `rearranged the room again (${successes} times now).`, "learned");
      else if (tries === 1) logPatch = addLog(state, "tried to rearrange the room. The cushion went the wrong way.", "tried");
      const next: State = {
        ...state,
        teaching: false,
        cushion: action.success ? "target" : action.failSpot,
        anim: action.success ? "cheer" : "shrug",
        animKey: state.animKey + 1,
        skill: { progress, tries, successes },
        status: action.success ? `${ROCK_NAME} slid the cushion into the cozy corner. He got it right!` : failCopy[action.failSpot],
        ...logPatch,
      };
      return nudgeSkills(next, {});
    }

    case "trickAttempt": {
      const existing = state.tricks.find((t) => t.name === action.name);
      const trick = trickAfter(existing, action.name, action.motion, action.success, action.gain);
      const tricks = existing ? state.tricks.map((t) => (t.name === action.name ? trick : t)) : [...state.tricks, trick];
      let logPatch: Partial<State> = {};
      if (!existing) logPatch = addLog(state, `tried a new trick called "${action.name}". It went sideways.`, "tried");
      else if (action.success && trick.successes === 1) logPatch = addLog(state, `learned the trick "${action.name}" (on try ${trick.tries}).`, "learned");
      const next: State = {
        ...state,
        tricks,
        lesson: action.name,
        anim: action.success ? "trick" : "fumble",
        motion: action.motion,
        animKey: state.animKey + 1,
        status: action.success
          ? `${ROCK_NAME} nailed "${action.name}"!`
          : `${ROCK_NAME} tries "${action.name}" and fumbles. Keep practicing.`,
        ...logPatch,
      };
      return nudgeSkills(next, {});
    }
    case "performTrick": {
      const trick = state.tricks.find((t) => t.name === action.name);
      if (!trick) return state;
      return { ...state, anim: "trick", motion: trick.motion, animKey: state.animKey + 1, status: `${ROCK_NAME} shows off "${trick.name}".` };
    }
    case "siblingDemo": {
      const trick = state.tricks.find((t) => t.name === action.trick);
      const sib = state.siblings.find((s) => s.id === action.siblingId);
      if (!trick || !sib) return state;
      return { ...state, anim: "trick", motion: trick.motion, animKey: state.animKey + 1, status: `${ROCK_NAME} shows ${sib.name} how to "${trick.name}"…` };
    }
    case "siblingAttempt": {
      const trick = state.tricks.find((t) => t.name === action.trick);
      const sib = state.siblings.find((s) => s.id === action.siblingId);
      if (!trick || !sib) return state;
      const existing = sib.tricks.find((t) => t.name === action.trick);
      const learned = trickAfter(existing, trick.name, trick.motion, action.success, action.gain);
      let next = updateSibling(state, sib.id, (s) => ({
        ...s,
        tricks: existing ? s.tricks.map((t) => (t.name === trick.name ? learned : t)) : [...s.tricks, learned],
        anim: action.success ? "trick" : "fumble",
        motion: trick.motion,
        animKey: s.animKey + 1,
      }));
      next = {
        ...next,
        status: action.success ? `${sib.name} copied "${trick.name}"! Big brother is proud.` : `${sib.name} tries to copy "${trick.name}" and wobbles over. Again!`,
      };
      if (action.success && learned.successes === 1) next = { ...next, ...addLog(next, `taught ${sib.name} the trick "${trick.name}".`, "learned") };
      return next;
    }
    case "siblingAnimDone":
      return updateSibling(state, action.siblingId, (s) => (s.phase === "hatched" ? { ...s, anim: "idle", motion: null } : s));

    case "awayGift": {
      const gift = { ...action.gift, id: state.nextId, day: state.day };
      const canGreet =
        !state.task &&
        !state.hibernating &&
        !state.giftOpen &&
        !state.teaching &&
        state.sleep !== "asleep" &&
        state.sleep !== "settling" &&
        state.sleep !== "chanting";
      if (!canGreet) return { ...state, pendingGift: gift, nextId: state.nextId + 1 };
      return {
        ...state,
        pendingGift: gift,
        nextId: state.nextId + 1,
        task: { kind: "greet" },
        rockSpot: "front",
        sleep: state.sleep === "drowsy" ? "awake" : state.sleep,
        status: `${ROCK_NAME} hurries up to the glass to say hi.`,
      };
    }
    case "openGift": {
      const gift = state.pendingGift;
      if (!gift) return state;
      const learned = state.tricks.filter((t) => t.successes > 0).map((t) => t.motion);
      const song = gift.kind === "song" || gift.kind === "sketchSong";
      return {
        ...state,
        pendingGift: null,
        giftOpen: gift,
        task: { kind: "gift" },
        sleep: state.sleep === "asleep" || state.sleep === "chanting" ? "awake" : state.sleep,
        rockSpot: "gift",
        showQueue: gift.kind === "show" ? learned : [],
        song: song ? { nonce: state.song.nonce + 1, seed: gift.seed } : state.song,
        status: `${ROCK_NAME} waddles up proudly next to his gift.`,
      };
    }
    case "closeGift": {
      const gift = state.giftOpen;
      if (!gift) return state;
      const base: State = { ...state, giftOpen: null, showQueue: [], anim: "idle", ...goHome(state) };
      if (gift.kind === "eggPebble") {
        if (state.siblings.length >= MAX_SIBLINGS) return base;
        const sibling = newSibling(state, action.name, action.hue, action.saturate);
        return { ...base, nextId: base.nextId + 1, siblings: [...base.siblings, sibling], status: "The baby pebble is resting in the terrarium. Warm it, water it, and give it sunlight." };
      }
      const firstOfKind = !state.keepsakes.some((k) => k.kind === gift.kind);
      return {
        ...base,
        keepsakes: [...state.keepsakes, gift],
        newKinds: firstOfKind ? [...state.newKinds, gift.kind] : state.newKinds,
        status: `${giftCopy[gift.kind].title} joins the keepsakes.`,
        ...addLog(base, `gave you ${giftCopy[gift.kind].title.toLowerCase()}.`, "note"),
      };
    }
    case "replaySong":
      return {
        ...state,
        song: { nonce: state.song.nonce + 1, seed: action.seed },
        newKinds: state.newKinds.filter((k) => k !== action.kind),
        anim: state.task ? state.anim : "bop",
        animKey: state.animKey + 1,
      };
    case "seenKind":
      return { ...state, newKinds: state.newKinds.filter((k) => k !== action.kind) };

    case "dress": {
      const key = outfitKey(action.target);
      const slot = OUTFITS[action.item].slot;
      const outfits = { ...state.outfits };
      for (const [k, o] of Object.entries(outfits)) {
        if (o[slot] === action.item && k !== key) outfits[k] = { ...o, [slot]: undefined };
      }
      outfits[key] = { ...outfits[key], [slot]: action.item };
      return { ...state, outfits };
    }
    case "undress": {
      const key = outfitKey(action.target);
      const slot = OUTFITS[action.item].slot;
      const current = state.outfits[key];
      if (!current || current[slot] !== action.item) return state;
      return { ...state, outfits: { ...state.outfits, [key]: { ...current, [slot]: undefined } } };
    }

    case "setTrait":
      return { ...state, trait: action.trait };

    case "dev": {
      const p = action.patch;
      let next = { ...state };
      if (p.time !== undefined) next.clock = Math.floor(next.clock) + Math.max(0, Math.min(0.999, p.time));
      if (p.sleepSkill !== undefined) next.skills = { ...next.skills, sleep: clamp01(p.sleepSkill) };
      if (p.growth !== undefined) next.growth = clamp01(p.growth);
      if (p.trait) next.trait = p.trait;
      if (p.level !== undefined) {
        const v = levelSkillValue(p.level);
        next.skills = { sleep: Math.max(v, next.skills.sleep), feeding: v, water: v, scratch: v, tricks: v };
      }
      if (p.tricks) {
        next.tricks = p.tricks.map((name) => ({ name, motion: motionFor(name), progress: 0.7, tries: 4, successes: 2 }));
      }
      if (p.dry) next.meters = { ...next.meters, water: 0 };
      if (p.dry) next.dryFor = HIBERNATE_AFTER - 4;
      if (p.hibernate) {
        next = { ...next, meters: { ...next.meters, water: 0 }, hibernating: true, wet: false, sunny: false, anim: "curl", dryFor: HIBERNATE_AFTER };
        next.status = `${ROCK_NAME} is hibernating as a plain little rock. Some water and sunlight will wake him.`;
      }
      if (p.siblings) {
        for (let i = 0; i < p.siblings.dormant && next.siblings.length < MAX_SIBLINGS; i++) {
          next = { ...next, nextId: next.nextId + 1, siblings: [...next.siblings, newSibling(next, "", 0, 1)] };
        }
        for (const h of p.siblings.hatched) {
          if (next.siblings.length >= MAX_SIBLINGS) break;
          const s = { ...newSibling(next, h.name, h.hue, h.saturate), phase: "hatched" as const, hatch: { warm: true, water: true, sun: true } };
          next = { ...next, nextId: next.nextId + 1, siblings: [...next.siblings, s] };
        }
      }
      return next;
    }

    case "load": {
      const s = action.saved;
      return {
        ...initialState(action.now),
        ...s,
        anim: s.hibernating ? "curl" : "idle",
        motion: null,
        teaching: false,
        task: null,
        rockSpot: s.sleep === "asleep" ? "bed" : "home",
        sleep: s.sleep === "asleep" ? "asleep" : "awake",
        giftOpen: null,
        showQueue: [],
        food: s.food.map((f) => (f.phase === "flying" || f.phase === "dropped" ? { ...f, phase: "shelf" } : f)),
        siblings: migrateSiblings(s.siblings).map((b) => ({
          ...b,
          anim: "idle" as const,
          motion: null,
          phase: b.phase === "cracking" ? ("hatched" as const) : b.phase,
        })),
        lastSeen: s.lastSeen,
      };
    }

    case "reset":
      return { ...initialState(action.now), trait: action.trait };
  }
}

/** The most urgent need under the threshold, if any. */
export function currentPing(meters: Record<Need, number>): Need | null {
  let worst: Need | null = null;
  for (const need of NEEDS) {
    if (meters[need] < NEED_AT && (worst === null || meters[need] < meters[worst])) worst = need;
  }
  return worst;
}

/**
 * Learning is deliberately slow and chance-based: a small random gain each try,
 * no success before try 3, and a guaranteed first success by try 4.
 */
export function rollTeachAttempt(skill: SkillProgress, rand: () => number = Math.random) {
  const tryNumber = skill.tries + 1;
  const success = skill.successes === 0 ? tryNumber >= 4 || (tryNumber === 3 && rand() < 0.35) : rand() < Math.min(0.85, skill.progress / 100 + 0.25);
  const gain = 5 + Math.floor(rand() * 6);
  const failSpots: FailSpot[] = ["wall", "flipped", "middle"];
  const failSpot = failSpots[Math.floor(rand() * failSpots.length)];
  return { success, gain, failSpot };
}

/** Same slow curve for named tricks: fumbles first, a guaranteed first success by try 4. */
export function rollTrickAttempt(trick: Pick<Trick, "tries" | "successes" | "progress"> | undefined, rand: () => number = Math.random) {
  const tries = trick?.tries ?? 0;
  const successes = trick?.successes ?? 0;
  const tryNumber = tries + 1;
  const success = successes === 0 ? tryNumber >= 4 || (tryNumber === 3 && rand() < 0.4) : rand() < Math.min(0.9, (trick?.progress ?? 0) + 0.35);
  return { success, gain: 0.12 + rand() * 0.08 };
}

const MOTION_WORDS: Record<Motion, string[]> = {
  spin: ["spin", "twirl", "turn", "pirouette", "circle"],
  hop: ["hop", "jump", "bounce", "leap", "skip"],
  wave: ["wave", "hi", "hello", "bye", "high five", "paw"],
  roll: ["roll", "tumble", "somersault", "flip"],
  bow: ["bow", "curtsy", "thank", "nod", "please"],
};
const MOTIONS = Object.keys(MOTION_WORDS) as Motion[];

/** Map a typed trick name to one of the five code motions. Unknown words hash to a stable motion. */
export function motionFor(name: string): Motion {
  const lower = name.toLowerCase();
  for (const m of MOTIONS) if (MOTION_WORDS[m].some((w) => lower.includes(w))) return m;
  let h = 0;
  for (const ch of lower) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return MOTIONS[h % MOTIONS.length];
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Richer gifts get likelier as smarts rise; simple ones stay possible. Growth, traits, and siblings tilt the odds a little. */
export function rollGiftKind(state: State, rand: () => number = Math.random): GiftKind {
  const level = smartsLevel(state);
  const learnedTricks = state.tricks.some((t) => t.successes > 0);
  const weights: Array<[GiftKind, number]> = [];
  for (const kind of Object.keys(GIFT_TIER) as GiftKind[]) {
    const tier = GIFT_TIER[kind];
    if (tier > level) continue;
    if (kind === "show" && !learnedTricks) continue;
    let w = tier * tier;
    if (kind === "eggPebble") w = state.siblings.length < MAX_SIBLINGS ? 1.5 : 0;
    if (kind === "rock" && growthStage(state.growth) === "baby") w += 3;
    if (kind === "flower" && state.trait === "flower") w += 2;
    if (kind === "bouquet" && state.trait === "antlers") w += 1;
    weights.push([kind, w]);
  }
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [kind, w] of weights) {
    r -= w;
    if (r <= 0) return kind;
  }
  return weights[weights.length - 1][0];
}

export function randomSiblingLook(rand: () => number = Math.random, taken: string[] = []) {
  const free = SIBLING_NAMES.filter((n) => !taken.includes(n));
  const names = free.length ? free : SIBLING_NAMES;
  return {
    name: names[Math.floor(rand() * names.length)],
    hue: Math.round(-60 + rand() * 120),
    saturate: Math.round((0.75 + rand() * 0.5) * 100) / 100,
  };
}

/** Which sprite to show for the main rock: the painted trait sprite once grown. */
export function mainSprite(state: Pick<State, "growth" | "trait">) {
  if (state.trait && growthStage(state.growth) === "grown" && PAINTED_TRAITS.includes(state.trait)) return traitSprite(state.trait);
  return ROCK_SRC;
}

export const SAVE_KEY = "pet-rock-save-v3";
export const TRAIT_KEY = "pet-rock-trait";
