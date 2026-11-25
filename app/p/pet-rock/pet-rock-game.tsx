"use client";

import { useEffect, useReducer, useRef, useState, type Dispatch, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Input } from "@/components/ui/input";
import { GiftArt, SparkleArt, WatercolorDefs } from "./art";
import { playMelody, playSleepChant, primeVoices } from "./audio";
import {
  AWAY_MS,
  GIFT_TIER,
  KEEPSAKE_KINDS,
  MAX_SIBLINGS,
  NEEDS,
  ROCK_NAME,
  SAVE_KEY,
  TRAITS,
  TRAIT_KEY,
  dayPart,
  giftCopy,
  growthStage,
  initialState,
  motionFor,
  needCopy,
  randomSiblingLook,
  reducer,
  rollGiftKind,
  rollTeachAttempt,
  rollTrickAttempt,
  smartsLevel,
  traitName,
  type Action,
  type DevPatch,
  type GiftKind,
  type RockId,
  type State,
  type Trait,
} from "./game";
import { Terrarium } from "./terrarium";
import "./pet-rock.css";

const TEACH_THINK_MS = 1000;
const CHANT_MS = 6500;
const SIBLING_COPY_MS = 1500;
const NOTIFY_KEY = "pet-rock-notify";

const laterSkills = ["Make arts and crafts", "Read a book"];

/*
 * Later: subscription items. The hat box and its drawer of outfits (beanie, scarf, flower crown, bow tie,
 * raincoat hood, round glasses) are the kind of small cosmetic items a future subscription could add.
 * Nothing here is for sale: no shop UI, no prices, no payments.
 */

type Dev = {
  enabled: boolean;
  speed: number;
  fresh: boolean;
  patch: DevPatch;
  awayNow: boolean;
  giftKind: GiftKind | null;
  /** Away threshold (and boot delay when awayAfter is in the query), in ms. */
  awayMs: number;
  /** True when `awayAfter` was in the query — boot waits that many seconds before the away beat. */
  awayAfterSet: boolean;
};

function readDev(): Dev {
  const q = new URLSearchParams(window.location.search);
  const enabled = process.env.NODE_ENV !== "production" || q.has("dev");
  const none: Dev = { enabled, speed: 1, fresh: false, patch: {}, awayNow: false, giftKind: null, awayMs: AWAY_MS, awayAfterSet: false };
  if (!enabled) return none;
  const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined);
  const patch: DevPatch = {};
  const time = q.get("time");
  const named: Record<string, number> = { morning: 0.02, day: 0.3, dusk: 0.56, night: 0.7, "before-night": 0.6 };
  if (time) patch.time = named[time] ?? Number(time);
  const sleep = num("sleepSkill") ?? num("bedMeansSleep");
  if (sleep !== undefined) patch.sleepSkill = sleep;
  const stage = q.get("stage");
  const growth = num("growth") ?? (stage ? { baby: 0.1, little: 0.45, grown: 0.85 }[stage] : undefined);
  if (growth !== undefined) patch.growth = growth;
  const trait = q.get("trait") as Trait | null;
  if (trait && TRAITS.includes(trait)) patch.trait = trait;
  if (num("level") !== undefined) patch.level = num("level");
  if (q.has("dry")) patch.dry = true;
  if (q.has("hibernate")) patch.hibernate = true;
  if (q.get("tricks")) patch.tricks = q.get("tricks")!.split(",").filter(Boolean);
  const pebbles = num("pebbles") ?? 0;
  const siblings = num("siblings") ?? 0;
  if (pebbles || siblings) {
    const hatched: Array<{ name: string; hue: number; saturate: number }> = [];
    for (let i = 0; i < siblings; i++) hatched.push(randomSiblingLook(Math.random, hatched.map((h) => h.name)));
    patch.siblings = { dormant: pebbles, hatched };
  }
  const gift = q.get("gift") as GiftKind | null;
  const awayAfterSet = q.has("awayAfter");
  return {
    enabled,
    speed: num("speed") ?? (q.has("fast") ? 20 : 1),
    fresh: q.has("fresh"),
    patch,
    // `awayAfter` alone also arms the away beat (after that many seconds).
    awayNow: q.has("away") || !!gift || awayAfterSet,
    giftKind: gift && gift in GIFT_TIER ? gift : null,
    awayMs: awayAfterSet ? Math.max(0, num("awayAfter")! * 1000) : AWAY_MS,
    awayAfterSet,
  };
}

export function PetRockGame() {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(0));
  const [ready, setReady] = useState(false);
  const [popover, setPopover] = useState<RockId | null>(null);
  const [pouchOpen, setPouchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notify, setNotify] = useState<"off" | "on" | "blocked" | "unsupported">("off");
  const devRef = useRef<Dev | null>(null);
  const timers = useRef<number[]>([]);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  });

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // Load the save, seed the trait, apply dev params, and roll a "while you were away" gift.
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const dev = readDev();
    devRef.current = dev;
    const now = Date.now();
    let saved: State | null = null;
    try {
      const raw = dev.fresh ? null : window.localStorage.getItem(SAVE_KEY);
      saved = raw ? (JSON.parse(raw) as State) : null;
      if (saved && saved.version !== 3) saved = null;
    } catch {
      saved = null;
    }
    if (saved) dispatch({ type: "load", saved, now });
    let trait = saved?.trait ?? null;
    if (!trait) {
      const stored = window.localStorage.getItem(TRAIT_KEY) as Trait | null;
      trait = stored && TRAITS.includes(stored) ? stored : TRAITS[Math.floor(Math.random() * TRAITS.length)];
      dispatch({ type: "setTrait", trait });
    }
    window.localStorage.setItem(TRAIT_KEY, dev.patch.trait ?? trait);
    if (Object.keys(dev.patch).length) dispatch({ type: "dev", patch: dev.patch });

    const away = saved && !saved.pendingGift && now - saved.lastSeen >= dev.awayMs;
    if (away || dev.awayNow) {
      // `?away&awayAfter=1` waits 1s then fires (so the wave is easy to catch). Plain `?away` is ~50ms.
      const delay = dev.awayAfterSet ? Math.max(50, dev.awayMs) : 50;
      later(() => {
        const s = stateRef.current;
        if (s.pendingGift) return;
        dispatch({ type: "awayGift", gift: { kind: dev.giftKind ?? rollGiftKind(s), seed: Math.floor(Math.random() * 1e9) } });
      }, delay);
    }
    primeVoices();
    later(() => {
      if (!("Notification" in window)) setNotify("unsupported");
      else if (window.localStorage.getItem(NOTIFY_KEY) === "on" && Notification.permission === "granted") setNotify("on");
      else if (Notification.permission === "denied") setNotify("blocked");
      setReady(true);
    }, 0);
  }, []);

  // Clock tick.
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => dispatch({ type: "tick", now: Date.now(), speed: devRef.current?.speed ?? 1 }), 1000);
    return () => window.clearInterval(id);
  }, [ready]);

  // Save, lightly debounced.
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      } catch {
        /* storage full or blocked: the game still works, it just won't remember */
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [state, ready]);

  // Away while the tab is hidden: roll a gift after the threshold and optionally send a notification.
  useEffect(() => {
    if (!ready) return;
    let timer = 0;
    const onVisibility = () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "hidden") return;
      timer = window.setTimeout(() => {
        const s = stateRef.current;
        if (s.pendingGift || s.giftOpen) return;
        const kind = rollGiftKind(s);
        dispatch({ type: "awayGift", gift: { kind, seed: Math.floor(Math.random() * 1e9) } });
        if (notify === "on" && "Notification" in window && Notification.permission === "granted") {
          new Notification(`${ROCK_NAME} has something for you`, { body: `While you were away, ${giftCopy[kind].away}.` });
        }
      }, devRef.current?.awayMs ?? AWAY_MS);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ready, notify]);

  // Sleep chant and the end of the bedtime song.
  const chantSeen = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const first = chantSeen.current === null;
    if (state.chant.nonce === chantSeen.current) return;
    chantSeen.current = state.chant.nonce;
    if (!first) playSleepChant(state.chant.soft);
  }, [ready, state.chant]);
  useEffect(() => {
    if (state.sleep !== "chanting") return;
    const nonce = state.chant.nonce;
    const t = window.setTimeout(() => dispatch({ type: "chantEnd", nonce }), CHANT_MS);
    return () => window.clearTimeout(t);
  }, [state.sleep, state.chant.nonce]);

  // Songs (gift songs and replays from the music-note keepsake).
  const songSeen = useRef<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const first = songSeen.current === null;
    if (state.song.nonce === songSeen.current) return;
    songSeen.current = state.song.nonce;
    if (!first) playMelody(state.song.seed);
  }, [ready, state.song]);

  // Close the gift moment on any tap, after a short grace period.
  useEffect(() => {
    if (!state.giftOpen) return;
    const openedAt = performance.now();
    const close = () => {
      if (performance.now() - openedAt < 600) return;
      const look = randomSiblingLook(Math.random, stateRef.current.siblings.map((s) => s.name));
      dispatch({ type: "closeGift", ...look });
    };
    window.addEventListener("pointerdown", close);
    const onKey = (e: KeyboardEvent) => (e.key === "Escape" || e.key === "Enter" ? close() : undefined);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [state.giftOpen]);

  function teach() {
    if (state.teaching) return;
    const outcome = rollTeachAttempt(state.skill);
    dispatch({ type: "teachStart" });
    later(() => dispatch({ type: "teachResult", ...outcome }), TEACH_THINK_MS);
  }

  function reset() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const trait = TRAITS[Math.floor(Math.random() * TRAITS.length)];
    window.localStorage.removeItem(SAVE_KEY);
    window.localStorage.setItem(TRAIT_KEY, trait);
    setPopover(null);
    setPouchOpen(false);
    setDrawerOpen(false);
    dispatch({ type: "reset", now: Date.now(), trait });
  }

  async function toggleNotify() {
    if (notify === "on") {
      window.localStorage.setItem(NOTIFY_KEY, "off");
      setNotify("off");
      return;
    }
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    if (result === "granted") {
      window.localStorage.setItem(NOTIFY_KEY, "on");
      setNotify("on");
    } else if (result === "denied") setNotify("blocked");
  }

  const night = state.sleep === "chanting" || state.sleep === "asleep";
  const level = smartsLevel(state);
  const stage = growthStage(state.growth);
  const part = dayPart(state.clock);

  return (
    <div className="space-y-6">
      <WatercolorDefs />
      <div
        className={cn("pointer-events-none fixed inset-0 z-40 bg-indigo-950 transition-opacity duration-[1500ms]", night ? "opacity-35" : "opacity-0")}
        aria-hidden
      />
      <div className="space-y-6">
        <div className="space-y-3">
          <Terrarium
            state={state}
            dispatch={dispatch}
            handlers={{
              onLongPress: (target) => {
                setPouchOpen(false);
                setPopover(target);
              },
              onOpenPouch: () => {
                setPopover(null);
                setPouchOpen(true);
              },
              onToggleDrawer: () => setDrawerOpen((o) => !o),
              drawerOpen,
            }}
          >
            {state.pendingGift && !state.giftOpen ? <AwayToast kind={state.pendingGift.kind} onOpen={() => dispatch({ type: "openGift" })} /> : null}
            {state.giftOpen ? <GiftMoment kind={state.giftOpen.kind} seed={state.giftOpen.seed} /> : null}
            {popover !== null ? <TrickPopover state={state} target={popover} dispatch={dispatch} later={later} onClose={() => setPopover(null)} /> : null}
            {pouchOpen ? <AdoptSheet state={state} dispatch={dispatch} onClose={() => setPouchOpen(false)} /> : null}
          </Terrarium>
          <p role="status" aria-live="polite" className="min-h-[3.3em] text-ink-muted">
            {state.status}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xl">{ROCK_NAME}</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral">
                  Day {state.day} · {{ morning: "morning", day: "daytime", dusk: "evening", night: "night" }[part]}
                </Badge>
                <Badge tone="primary">{stage} rock</Badge>
              </div>
            </div>
            {state.trait ? (
              <p className="text-base text-ink-muted">
                Trait: {traitName(state.trait)}
                {stage === "baby" ? " (shows up as he grows)" : stage === "little" ? " (just sprouting)" : ""}
              </p>
            ) : null}
            <ul className="space-y-3">
              {NEEDS.map((need) => (
                <li key={need}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-ink">{needCopy[need].label}</span>
                    <span className="text-base text-ink-subtle">{needCopy[need].hint}</span>
                  </div>
                  <div className="mt-1 h-3 overflow-hidden rounded-full bg-surface ring-1 ring-line" aria-hidden>
                    <div
                      className={cn("h-full rounded-full transition-[width] duration-700", state.hibernating ? "bg-stone-300" : "bg-primary/80")}
                      style={{ width: `${Math.round(state.meters[need])}%` }}
                    />
                  </div>
                  <span className="sr-only">{Math.round(state.meters[need])} percent</span>
                </li>
              ))}
            </ul>
            {state.hibernating ? (
              <p className="rounded-xl bg-surface p-3 text-base text-ink-muted">
                Hibernating, not hurt. Needs are paused. Drag the water dish over him, and tap the window for light.
              </p>
            ) : null}
          </Card>

          <LearningCard state={state} level={level} onPick={() => dispatch({ type: "pickSkill" })} onTeach={teach} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <KeepsakeShelf state={state} level={level} dispatch={dispatch} />
        <Card className="space-y-4 sm:p-6">
          <CardTitle className="text-xl">What {ROCK_NAME} learned</CardTitle>
          <ol className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {state.log.map((entry) => (
              <li key={entry.id} className="flex gap-3 text-base">
                <Badge tone={entry.kind === "learned" ? "success" : entry.kind === "tried" ? "warning" : "neutral"} className="h-fit shrink-0">
                  Day {entry.day}
                </Badge>
                <span className="text-ink">
                  {ROCK_NAME} {entry.text}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <CardTitle className="text-xl">Gift notes</CardTitle>
          <CardDescription>
            {notify === "unsupported"
              ? "This browser can't show notifications. Gifts still wait for you here."
              : notify === "blocked"
                ? "Notifications are blocked in your browser settings. Gifts still wait for you here."
                : `Optional: get a small note when ${ROCK_NAME} makes you something while this tab is in the background.`}
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-3">
          {notify === "off" || notify === "on" ? (
            <Button variant="secondary" onClick={toggleNotify}>
              {notify === "on" ? "Turn off gift notes" : "Turn on gift notes"}
            </Button>
          ) : null}
          <Button variant="secondary" onClick={reset}>
            Start over
          </Button>
        </div>
      </Card>
    </div>
  );
}

function AwayToast({ kind, onOpen }: { kind: GiftKind; onOpen: () => void }) {
  const full = `While you were away, ${giftCopy[kind].away}. Tap to see.`;
  return (
    <button
      type="button"
      onClick={onOpen}
      title={full}
      aria-label={full}
      className="pet-rock-toast absolute top-[2%] left-1/2 flex min-h-tap max-w-[min(94%,420px)] -translate-x-1/2 items-center gap-2 rounded-full border border-orange-200 bg-orange-50/95 py-1 pr-2.5 pl-1.5 text-left text-sm leading-none text-ink shadow-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary sm:max-w-[92%] sm:gap-3 sm:py-2 sm:pr-5 sm:pl-3 sm:text-base sm:leading-snug"
      style={{ zIndex: 440 }}
    >
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 sm:h-9 sm:w-9">
        <span className="h-4 w-4 sm:h-6 sm:w-6">
          <GiftArt kind={kind === "eggPebble" ? "eggPebble" : kind} seed={1} small />
        </span>
        <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-rose-400 sm:h-3.5 sm:w-3.5" aria-hidden />
      </span>
      {/* Compact single-line on phones so the pill never covers the wave scene. */}
      <span className="min-w-0 whitespace-nowrap sm:hidden">
        <span className="font-semibold">Away gift.</span> <span className="text-ink-muted">Tap to see.</span>
      </span>
      <span className="hidden min-w-0 sm:inline">
        <span className="font-semibold">While you were away, {giftCopy[kind].away}.</span> <span className="text-ink-muted">Tap to see.</span>
      </span>
    </button>
  );
}

function GiftMoment({ kind, seed }: { kind: GiftKind; seed: number }) {
  const song = kind === "song" || kind === "sketchSong";
  return (
    <>
      <div className="pet-rock-fade-in pointer-events-none absolute inset-0 bg-stone-900/30" style={{ zIndex: 410 }} aria-hidden />
      <div
        role="dialog"
        aria-label={giftCopy[kind].title}
      className="pet-rock-pop absolute top-[5%] left-1/2 max-h-[90%] w-[min(78%,360px)] -translate-x-1/2 overflow-y-auto rounded-[28px] bg-amber-50 p-4 shadow-xl"
      style={{ zIndex: 430, boxShadow: "inset 0 0 40px rgb(251 191 36 / 0.35)" }}
    >
        <div className="mx-auto aspect-[100/66] w-full">
          <GiftArt kind={kind} seed={seed} />
        </div>
        <p className="mt-2 text-center font-heading text-xl font-semibold text-ink">{giftCopy[kind].title}</p>
        <p className="text-center text-base text-ink-muted">
          {kind === "eggPebble"
            ? "A sleepy baby pebble. It will need warmth, water, and sun."
            : kind === "show"
              ? "He performs every trick he knows."
              : song
                ? "He hums it for you and bops along."
                : "He looks very proud."}{" "}
          Tap anywhere to close.
        </p>
      </div>
    </>
  );
}

function TrickPopover({
  state,
  target,
  dispatch,
  later,
  onClose,
}: {
  state: State;
  target: RockId;
  dispatch: Dispatch<Action>;
  later: (fn: () => void, ms: number) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const learned = state.tricks.filter((t) => t.successes > 0);
  const practicing = state.tricks.filter((t) => t.successes === 0);
  const sibling = target === "main" ? null : state.siblings.find((s) => s.id === target);
  const blocked = state.hibernating || state.sleep === "asleep" || !!state.task;

  const attempt = (trickName: string) => {
    const clean = trickName.trim().toLowerCase().slice(0, 24);
    if (!clean || blocked) return;
    const existing = state.tricks.find((t) => t.name === clean);
    const roll = rollTrickAttempt(existing);
    dispatch({ type: "trickAttempt", name: clean, motion: existing?.motion ?? motionFor(clean), ...roll });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    attempt(name);
    setName("");
  };
  const teachSibling = (trick: string) => {
    if (!sibling || blocked) return;
    dispatch({ type: "siblingDemo", siblingId: sibling.id, trick });
    const existing = sibling.tricks.find((t) => t.name === trick);
    const roll = rollTrickAttempt(existing);
    later(() => dispatch({ type: "siblingAttempt", siblingId: sibling.id, trick, ...roll }), SIBLING_COPY_MS);
  };

  return (
    <div
      role="dialog"
      aria-label={sibling ? `Have ${ROCK_NAME} teach ${sibling.name}` : `Teach ${ROCK_NAME} a trick`}
      className="pet-rock-pop absolute top-[2%] left-[2%] max-h-[90%] w-[min(94%,340px)] space-y-3 overflow-y-auto rounded-2xl border border-line bg-white/95 p-4 shadow-lg"
      style={{ zIndex: 450 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-heading text-lg font-semibold text-ink">{sibling ? `Teach ${sibling.name}` : "Tricks"}</p>
        <Button variant="secondary" className="min-h-tap px-3" onClick={onClose}>
          Close
        </Button>
      </div>
      {sibling ? (
        learned.length ? (
          <div className="flex flex-wrap gap-2">
            {learned.map((t) => {
              const copied = sibling.tricks.find((s) => s.name === t.name);
              return (
                <Button key={t.name} variant="secondary" disabled={blocked} onClick={() => teachSibling(t.name)}>
                  have him teach: {t.name}
                  {copied?.successes ? " ✓" : ""}
                </Button>
              );
            })}
          </div>
        ) : (
          <p className="text-base text-ink-muted">{ROCK_NAME} doesn&apos;t know any tricks yet. Hold {ROCK_NAME} to teach him one first.</p>
        )
      ) : (
        <>
          <form onSubmit={submit} className="flex items-end gap-2">
            <div className="flex-1">
              <Input label="New trick" placeholder="teach him a trick..." value={name} maxLength={24} onChange={(e) => setName(e.target.value)} className="min-h-tap" autoFocus />
            </div>
            <Button type="submit" disabled={!name.trim() || blocked}>
              Try
            </Button>
          </form>
          {practicing.length ? (
            <div>
              <p className="text-base font-semibold text-ink">Still practicing</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {practicing.map((t) => (
                  <Button key={t.name} variant="secondary" disabled={blocked} onClick={() => attempt(t.name)}>
                    try {t.name} again
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          {learned.length ? (
            <div>
              <p className="text-base font-semibold text-ink">He knows</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {learned.map((t) => (
                  <Button key={t.name} variant="secondary" disabled={blocked} onClick={() => dispatch({ type: "performTrick", name: t.name })}>
                    {t.name}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function AdoptSheet({ state, dispatch, onClose }: { state: State; dispatch: Dispatch<Action>; onClose: () => void }) {
  const full = state.siblings.length >= MAX_SIBLINGS;
  return (
    <div
      role="dialog"
      aria-label="Adopt a baby rock"
      className="pet-rock-toast absolute inset-x-[4%] bottom-[3%] max-h-[90%] space-y-3 overflow-y-auto rounded-2xl border border-orange-200 bg-orange-50/95 p-4 shadow-lg sm:inset-x-[18%]"
      style={{ zIndex: 450 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-lg font-semibold text-ink">Adopt a baby rock</p>
          <p className="text-base text-ink-muted">A sleepy pebble arrives. Warm it, water it, and give it sun to hatch a little sibling.</p>
        </div>
        <Button variant="secondary" className="min-h-tap shrink-0 px-3" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={full}
          onClick={() => {
            dispatch({ type: "adopt", ...randomSiblingLook(Math.random, state.siblings.map((s) => s.name)) });
            onClose();
          }}
        >
          Get one
        </Button>
        <Badge tone="neutral">demo, free in prototype</Badge>
        {full ? <span className="text-base text-ink-muted">The terrarium is full (3 siblings max).</span> : null}
      </div>
    </div>
  );
}

function LearningCard({ state, level, onPick, onTeach }: { state: State; level: number; onPick: () => void; onTeach: () => void }) {
  const lessonTrick = state.lesson !== "rearrange" ? state.tricks.find((t) => t.name === state.lesson) : undefined;
  const progress = lessonTrick ? Math.round(lessonTrick.progress * 100) : Math.round(state.skill.progress);
  const tries = lessonTrick ? lessonTrick.tries : state.skill.tries;
  const successes = lessonTrick ? lessonTrick.successes : state.skill.successes;
  const skills: Array<[string, number]> = [
    ["Bed means sleep", state.skills.sleep],
    ["Feeding", state.skills.feeding],
    ["Water dish", state.skills.water],
    ["Scratch bond", state.skills.scratch],
    ["Tricks", state.skills.tricks],
  ];
  return (
    <Card className="space-y-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <CardTitle className="text-xl">Teach</CardTitle>
        <Badge key={level} tone="success" className="pet-rock-learn-pulse">
          Smarts {level} of 5
        </Badge>
      </div>
      {!state.skillPicked ? (
        <div className="space-y-2">
          <Button className="w-full" onClick={onPick}>
            Pick a skill: Rearrange the room
          </Button>
          {laterSkills.map((s) => (
            <Button key={s} variant="secondary" className="w-full" disabled>
              {s} (later)
            </Button>
          ))}
        </div>
      ) : (
        <Button className="w-full" onClick={onTeach} disabled={state.teaching || state.hibernating}>
          {state.teaching ? "Thinking…" : "Teach: rearrange the room"}
        </Button>
      )}
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-ink">{lessonTrick ? `Trick: ${lessonTrick.name}` : "Rearrange the room"}</span>
          <span className="text-base text-ink-subtle">{progress}% learned</span>
        </div>
        <div key={`${state.lesson}-${tries}`} className="pet-rock-learn-pulse mt-1 h-3 overflow-hidden rounded-full bg-surface ring-1 ring-line">
          <div className="h-full rounded-full bg-amber-400 transition-[width] duration-700" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-1 text-base text-ink-muted">{tries ? `Got it right ${successes} of ${tries} ${tries === 1 ? "try" : "tries"}.` : "Not tried yet."}</p>
      </div>
      <ul className="space-y-1.5">
        {skills.map(([label, value]) => (
          <li key={label} className="flex items-center gap-3 text-base">
            <span className="w-36 shrink-0 text-ink-muted">{label}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface ring-1 ring-line" aria-hidden>
              <span className="block h-full rounded-full bg-primary/60" style={{ width: `${Math.round(value * 100)}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="text-base text-ink-subtle">Hold {ROCK_NAME} to teach him a named trick.</p>
    </Card>
  );
}

const UNLOCK_LEVEL: Record<GiftKind, number> = { rock: 1, flower: 1, eggPebble: 1, bouquet: 2, sandArt: 2, sketch: 3, song: 4, sketchSong: 5, show: 5 };

function KeepsakeShelf({ state, level, dispatch }: { state: State; level: number; dispatch: Dispatch<Action> }) {
  return (
    <Card className="space-y-4 sm:p-6">
      <CardTitle className="text-xl">Keepsakes shelf</CardTitle>
      <CardDescription className="mt-0">Gifts he makes while you&apos;re away. Smarter rocks make richer gifts.</CardDescription>
      <ul className="grid grid-cols-4 gap-3">
        {KEEPSAKE_KINDS.map((kind) => {
          const owned = state.keepsakes.filter((k) => k.kind === kind);
          const latest = owned[owned.length - 1];
          const unlocked = level >= UNLOCK_LEVEL[kind];
          const isNew = state.newKinds.includes(kind);
          const song = kind === "song" || kind === "sketchSong";
          return (
            <li key={kind} className="relative">
              <button
                type="button"
                disabled={!latest}
                onClick={() => {
                  if (!latest) return;
                  if (song) dispatch({ type: "replaySong", seed: latest.seed, kind });
                  else if (isNew) dispatch({ type: "seenKind", kind });
                }}
                aria-label={latest ? `${giftCopy[kind].title}${owned.length > 1 ? `, ${owned.length} of them` : ""}${song ? ". Tap to replay." : ""}` : unlocked ? `${giftCopy[kind].title}: not yet` : `Locked until smarts level ${UNLOCK_LEVEL[kind]}`}
                className={cn(
                  "flex aspect-square w-full min-h-tap flex-col items-center justify-center rounded-xl border p-1.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  latest ? "border-orange-200 bg-orange-50" : "border-dashed border-line bg-surface",
                )}
              >
                {latest ? (
                  <span className="block h-full w-full">
                    <GiftArt kind={kind} seed={latest.seed} small />
                  </span>
                ) : (
                  <span className="text-center text-sm leading-tight text-ink-subtle">{unlocked ? "?" : `Level ${UNLOCK_LEVEL[kind]}`}</span>
                )}
              </button>
              {owned.length > 1 ? <span className="absolute right-1 bottom-1 rounded-full bg-white px-1.5 text-sm font-semibold text-ink-muted">×{owned.length}</span> : null}
              {isNew ? (
                <span className="pointer-events-none absolute -top-2 -right-2 flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 text-sm font-semibold text-warning">
                  <span className="pet-rock-new block h-3.5 w-3.5">
                    <SparkleArt />
                  </span>
                  new!
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
