// All state is local and illustrative. Nothing here is persisted or sent anywhere.

export const ROCK_NAME = "Pebble";
export const ROCK_SRC = "/pet-rock/rock-clay.png";
export const ROCK_FALLBACK_SRC = "/pet-rock/rock-clay.svg";

export type Need = "water" | "food" | "scratches";
export type Anim = "idle" | "bounce" | "wiggle" | "nibble" | "try" | "cheer" | "shrug";
export type CushionSpot = "start" | "target" | "wall" | "flipped" | "middle";
export type FailSpot = Exclude<CushionSpot, "start" | "target">;

export type LogEntry = {
  id: number;
  day: number;
  text: string;
  kind: "note" | "tried" | "learned";
};

export type SkillProgress = {
  progress: number;
  tries: number;
  successes: number;
};

export type State = {
  meters: Record<Need, number>;
  anim: Anim;
  animKey: number;
  cushion: CushionSpot;
  teaching: boolean;
  skillPicked: boolean;
  skill: SkillProgress;
  status: string;
  cared: Record<Need, boolean>;
  log: LogEntry[];
  nextId: number;
  day: number;
};

export const NEEDS: Need[] = ["water", "food", "scratches"];

/** A meter under this value makes the rock ping you. */
export const NEED_AT = 45;
const CARE_BOOST = 45;

/** Points lost per one-second tick. Water drops first so the first ping lands in about 10 seconds. */
const DECAY: Record<Need, number> = { water: 1.8, food: 0.9, scratches: 1.2 };

export const needCopy: Record<
  Need,
  { label: string; action: string; ping: string; reaction: string; firstLesson: string; anim: Anim }
> = {
  water: {
    label: "Water",
    action: "Give water",
    ping: "Thirsty",
    reaction: `${ROCK_NAME} sips the water and does a happy bounce.`,
    firstLesson: "learned that water is nice",
    anim: "bounce",
  },
  food: {
    label: "Food",
    action: "Feed",
    ping: "Hungry",
    reaction: `${ROCK_NAME} nibbles a mineral crumb. Crunch, crunch.`,
    firstLesson: "learned that mineral crumbs are tasty",
    anim: "nibble",
  },
  scratches: {
    label: "Scratches",
    action: "Scratch",
    ping: "Itchy",
    reaction: `${ROCK_NAME} wiggles all over. That was the spot.`,
    firstLesson: "learned that scratches feel good",
    anim: "wiggle",
  },
};

const failCopy: Record<FailSpot, string> = {
  wall: `${ROCK_NAME} pushed the cushion the wrong way. Bonk, into the wall.`,
  flipped: `${ROCK_NAME} flipped the cushion upside down and looked very proud.`,
  middle: `${ROCK_NAME} dragged the cushion to the middle of the room and sat on it.`,
};

export function initialState(): State {
  return {
    meters: { water: 62, food: 88, scratches: 80 },
    anim: "idle",
    animKey: 0,
    cushion: "start",
    teaching: false,
    skillPicked: false,
    skill: { progress: 0, tries: 0, successes: 0 },
    status: `${ROCK_NAME} is wobbling around the room.`,
    cared: { water: false, food: false, scratches: false },
    log: [{ id: 0, day: 1, text: "woke up in a new room. Knows nothing yet.", kind: "note" }],
    nextId: 1,
    day: 1,
  };
}

export type Action =
  | { type: "tick" }
  | { type: "care"; need: Need }
  | { type: "animDone" }
  | { type: "pickSkill" }
  | { type: "teachStart" }
  | { type: "teachResult"; success: boolean; gain: number; failSpot: FailSpot }
  | { type: "reset" };

function addLog(state: State, text: string, kind: LogEntry["kind"]): Pick<State, "log" | "nextId"> {
  return {
    log: [{ id: state.nextId, day: state.day, text, kind }, ...state.log],
    nextId: state.nextId + 1,
  };
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "tick": {
      const meters = { ...state.meters };
      for (const need of NEEDS) {
        meters[need] = Math.max(0, meters[need] - DECAY[need]);
      }
      return { ...state, meters };
    }
    case "care": {
      const copy = needCopy[action.need];
      const meters = {
        ...state.meters,
        [action.need]: Math.min(100, state.meters[action.need] + CARE_BOOST),
      };
      const firstTime = !state.cared[action.need];
      return {
        ...state,
        meters,
        anim: copy.anim,
        animKey: state.animKey + 1,
        status: copy.reaction,
        cared: { ...state.cared, [action.need]: true },
        ...(firstTime ? addLog(state, copy.firstLesson, "learned") : {}),
      };
    }
    case "animDone":
      return { ...state, anim: "idle" };
    case "pickSkill":
      return { ...state, skillPicked: true };
    case "teachStart":
      return {
        ...state,
        teaching: true,
        cushion: "start",
        anim: "try",
        animKey: state.animKey + 1,
        status: `${ROCK_NAME} is thinking very hard about the cushion…`,
      };
    case "teachResult": {
      const { skill } = state;
      const tries = skill.tries + 1;
      const successes = skill.successes + (action.success ? 1 : 0);
      const progress = Math.min(100, skill.progress + action.gain + (action.success ? 6 : 0));
      let logPatch: Partial<State> = {};
      if (action.success && successes === 1) {
        logPatch = addLog(state, `learned to rearrange the room (got it right once, on try ${tries}).`, "learned");
      } else if (action.success) {
        logPatch = addLog(state, `rearranged the room again (${successes} times now).`, "learned");
      } else if (tries === 1) {
        logPatch = addLog(state, "tried to rearrange the room. The cushion went the wrong way.", "tried");
      }
      return {
        ...state,
        teaching: false,
        cushion: action.success ? "target" : action.failSpot,
        anim: action.success ? "cheer" : "shrug",
        animKey: state.animKey + 1,
        skill: { progress, tries, successes },
        status: action.success
          ? `${ROCK_NAME} slid the cushion into the cozy corner. It got it right!`
          : failCopy[action.failSpot],
        ...logPatch,
      };
    }
    case "reset":
      return initialState();
  }
}

/** The most urgent need under the threshold, if any. */
export function currentPing(meters: Record<Need, number>): Need | null {
  let worst: Need | null = null;
  for (const need of NEEDS) {
    if (meters[need] < NEED_AT && (worst === null || meters[need] < meters[worst])) {
      worst = need;
    }
  }
  return worst;
}

/**
 * Learning is deliberately slow and chance-based: a small random gain each try,
 * no success before try 3, and a guaranteed first success by try 4.
 */
export function rollTeachAttempt(skill: SkillProgress, rand: () => number = Math.random) {
  const tryNumber = skill.tries + 1;
  let success: boolean;
  if (skill.successes === 0) {
    success = tryNumber >= 4 || (tryNumber === 3 && rand() < 0.35);
  } else {
    success = rand() < Math.min(0.85, skill.progress / 100 + 0.25);
  }
  const gain = 5 + Math.floor(rand() * 6);
  const failSpots: FailSpot[] = ["wall", "flipped", "middle"];
  const failSpot = failSpots[Math.floor(rand() * failSpots.length)];
  return { success, gain, failSpot };
}
