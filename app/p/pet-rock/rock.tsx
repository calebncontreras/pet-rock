"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/components/ui/cn";
import { CracksArt, MouthArt, OutfitArt, TraitArt } from "./art";
import { KeyedIdleVideo } from "./idle-video";
import {
  CLAY_SRC,
  ROCK_BACK_SRC,
  ROCK_SIDE_SRC,
  ROCK_SIDE_STEP_SRC,
  ROCK_SRC,
  ROCK_THREE_Q_SRC,
  SPRITE_H,
  SPRITE_W,
  SVG_FALLBACK_SRC,
  type Anim,
  type Motion,
  type Outfit,
  type RockFacing,
  type Stage,
  type Trait,
} from "./game";

/** Eye boxes as % of the 480×590 sprite canvas: [x, y, w, h] for the left and right eye. */
const EYES: Record<string, [number[], number[]]> = {
  [ROCK_SRC]: [
    [39.6, 38.0, 6.5, 13.7],
    [56.9, 39.2, 5.8, 13.6],
  ],
  "/pet-rock/rock-watercolor-antlers.png": [
    [40.0, 40.5, 6.0, 13.1],
    [56.5, 41.7, 5.4, 12.7],
  ],
  "/pet-rock/rock-watercolor-fur.png": [
    [40.0, 39.3, 6.2, 13.4],
    [56.9, 40.5, 5.8, 13.2],
  ],
  "/pet-rock/rock-watercolor-horns.png": [
    [39.6, 38.0, 6.5, 13.7],
    [56.9, 39.0, 5.8, 13.6],
  ],
};

const STAGE_SHAPE: Record<Stage, { scale: number; sx: number; sy: number }> = {
  baby: { scale: 0.8, sx: 1.05, sy: 0.93 },
  little: { scale: 0.92, sx: 1, sy: 1 },
  grown: { scale: 1.05, sx: 0.98, sy: 1.04 },
};

const FACING_SRC: Record<RockFacing, string> = {
  front: ROCK_SRC,
  side: ROCK_SIDE_SRC,
  threeQuarter: ROCK_THREE_Q_SRC,
  back: ROCK_BACK_SRC,
};

export type RockLook = {
  src: string;
  anim: Anim;
  animKey: number;
  motion: Motion | null;
  walking: boolean;
  /** Lean into the walk: -1 left, 1 right (fractional ok). */
  walkLean?: number;
  /** Which turnaround view to show while traveling. Idle/interactions stay front. */
  facing?: RockFacing;
  /** Mirror the side / three-quarter sprites when moving left. */
  facingFlip?: boolean;
  asleep: boolean;
  drowsy: boolean;
  hibernating: boolean;
  wet: boolean;
  /** 0 = fine, 1 = bone dry. Fades color as water runs low. */
  dryness: number;
  stage: Stage;
  trait: Trait | null;
  outfit: Outfit | undefined;
  tint?: { hue: number; saturate: number };
  /** Bop count for the song dance. */
  beats?: number;
  /** Feet row in the bowl (stage %); used to darken him toward the back. */
  depthY?: number;
  /** Day part so his tint matches the painting. */
  dayPart?: "morning" | "day" | "dusk" | "night";
  /** Finger stopped overhead — tip back and look up. */
  lookingUp?: boolean;
};

function animClass(anim: Anim, motion: Motion | null, asleep: boolean) {
  if (anim === "trick" && motion) return `pet-rock-trick-${motion}`;
  if (anim === "fumble" && motion) return `pet-rock-fumble-${motion}`;
  if (anim === "idle") return asleep ? "pet-rock-sleep-low" : "pet-rock-shift";
  return `pet-rock-${anim}`;
}

export function RockFigure({ look, onAnimEnd, className }: { look: RockLook; onAnimEnd: () => void; className?: string }) {
  const {
    src,
    anim,
    animKey,
    motion,
    walking,
    walkLean = 0,
    facing = "front",
    facingFlip = false,
    asleep,
    drowsy,
    hibernating,
    wet,
    dryness,
    stage,
    trait,
    outfit,
    tint,
    depthY = 68,
    dayPart = "day",
    lookingUp = false,
  } = look;
  const [failed, setFailed] = useState<string[]>([]);
  const [clayVideo, setClayVideo] = useState<"loading" | "ready" | "failed">("loading");
  const [turnKey, setTurnKey] = useState(0);
  const prevFacing = useRef(`${facing}:${facingFlip}`);
  const motionRef = useRef<HTMLDivElement>(null);
  /** Suppress animationend fired when we restart the one-shot (e.g. bop → puzzled). */
  const ignoreAnimEnd = useRef(false);

  useLayoutEffect(() => {
    const el = motionRef.current;
    if (!el) return;
    ignoreAnimEnd.current = true;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    const t = window.setTimeout(() => {
      ignoreAnimEnd.current = false;
    }, 40);
    return () => window.clearTimeout(t);
  }, [animKey]);

  useEffect(() => {
    const key = `${facing}:${facingFlip}`;
    if (prevFacing.current !== key) {
      prevFacing.current = key;
      setTurnKey((k) => k + 1);
    }
  }, [facing, facingFlip]);

  const traitSpriteFailed = src !== ROCK_SRC && failed.includes(src);
  const mode: "watercolor" | "clay" | "svg" = !failed.includes(ROCK_SRC) ? "watercolor" : !failed.includes(CLAY_SRC) ? "clay" : "svg";
  // Painted trait sprites are front-only; other facings use the turnaround base + SVG trait.
  const useTurnaround = mode === "watercolor" && facing !== "front";
  const baseFacingSrc = FACING_SRC[facing];
  const frontSrc = mode === "watercolor" ? (traitSpriteFailed ? ROCK_SRC : src) : mode === "clay" ? CLAY_SRC : SVG_FALLBACK_SRC;
  const shownSrc = useTurnaround ? baseFacingSrc : frontSrc;
  const fail = (which: string) => setFailed((f) => (f.includes(which) ? f : [...f, which]));

  const paintedTrait = mode === "watercolor" && facing === "front" && shownSrc !== ROCK_SRC;
  const showSvgTrait = trait && stage !== "baby" && !paintedTrait && facing !== "back";
  const shape = STAGE_SHAPE[stage];
  const eyes = mode === "watercolor" && facing === "front" ? EYES[shownSrc] : undefined;
  const narrowHat = (trait === "antlers" || trait === "horns") && stage !== "baby";
  const lid = hibernating || asleep || anim === "curl" ? "closed" : drowsy ? "heavy" : anim === "cheer" || anim === "proud" ? "happy" : "blink";
  const hideFaceAccessories = facing === "back";
  const sideWalk = walking && facing === "side" && mode === "watercolor";
  const codeWaddle = walking && !sideWalk;

  const filters: string[] = [];
  if (tint) filters.push(`hue-rotate(${tint.hue}deg)`, `saturate(${tint.saturate})`);
  if (hibernating) filters.push(wet ? "saturate(0.85) brightness(0.9)" : "saturate(0.18) sepia(0.35) brightness(1.08) contrast(0.88)");
  else if (dryness > 0) filters.push(`saturate(${1 - dryness * 0.55}) sepia(${dryness * 0.25})`);
  const back = Math.max(0, Math.min(1, (58 - depthY) / 28));
  if (!hibernating) {
    filters.push(`brightness(${1.04 - back * 0.14})`, `saturate(${1.02 - back * 0.12})`);
    if (dayPart === "dusk") filters.push("sepia(0.18)", "hue-rotate(-8deg)");
    if (dayPart === "night") filters.push("brightness(0.82)", "saturate(0.75)", "hue-rotate(12deg)");
    if (dayPart === "morning") filters.push("sepia(0.06)");
  }
  const spriteStyle: CSSProperties = { filter: filters.join(" ") || undefined };

  const spriteImg = (imgSrc: string, extra?: string, absolute = true) => (
    <Image
      src={imgSrc}
      alt=""
      width={SPRITE_W}
      height={SPRITE_H}
      unoptimized
      draggable={false}
      onError={() => fail(imgSrc === ROCK_SRC || imgSrc.startsWith("/pet-rock/rock-watercolor") ? (imgSrc.includes("watercolor-") ? imgSrc : ROCK_SRC) : imgSrc)}
      className={cn(
        "pointer-events-none w-full select-none",
        absolute ? "absolute inset-x-0 bottom-0 h-full" : "h-full",
        extra,
      )}
    />
  );

  const clayIdle =
    mode === "clay" && clayVideo !== "failed" && !walking && !hibernating && facing === "front" ? (
      <div className="absolute inset-x-0 bottom-0" style={{ height: `${(483 / SPRITE_H) * 100}%` }}>
        <KeyedIdleVideo hidden={clayVideo !== "ready"} onReady={() => setClayVideo("ready")} onFail={() => setClayVideo("failed")} />
        {clayVideo !== "ready" ? (
          <Image src={CLAY_SRC} alt="" width={480} height={483} unoptimized draggable={false} className="absolute inset-0 h-full w-full select-none" onError={() => fail(CLAY_SRC)} />
        ) : null}
      </div>
    ) : null;

  const waveRig = (anim === "trick" || anim === "fumble") && motion === "wave" && facing === "front";

  const body = () => {
    if (clayIdle) return clayIdle;
    if (sideWalk) {
      return (
        <>
          {spriteImg(ROCK_SIDE_SRC, "pet-rock-side-a")}
          {spriteImg(ROCK_SIDE_STEP_SRC, "pet-rock-side-b")}
        </>
      );
    }
    if (waveRig) {
      return (
        <>
          {spriteImg(shownSrc, "pet-rock-rig-body")}
          <div className="absolute inset-0">{spriteImg(shownSrc, "pet-rock-rig-left")}</div>
          <div className={cn("absolute inset-0", anim === "trick" ? "pet-rock-wave-limb" : "pet-rock-wave-flop")}>{spriteImg(shownSrc, "pet-rock-rig-right")}</div>
        </>
      );
    }
    return spriteImg(shownSrc);
  };

  const maskSrc = sideWalk ? ROCK_SIDE_SRC : shownSrc;

  return (
    <div className={cn("pet-rock-figure relative", walking && "pet-rock-figure-walk", sideWalk && "pet-rock-side-step", lookingUp && "pet-rock-look-up", className)}>
      <span
        className="pet-rock-contact-shadow pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-stone-900/35 blur-[4px]"
        style={{ bottom: "-1%", width: "70%", height: "9%" }}
        aria-hidden
      />
      <div className="relative origin-bottom" style={{ transform: `scale(${shape.scale * shape.sx}, ${shape.scale * shape.sy})`, transition: "transform 1.2s ease" }}>
        <div
          ref={motionRef}
          className={cn(
            "relative origin-bottom",
            animClass(anim, motion, asleep),
            sideWalk && "pet-rock-walk-side",
            codeWaddle && "pet-rock-walk-waddle",
          )}
          style={{ "--pr-beats": look.beats ?? 6, "--pr-lean": walkLean * 4 } as CSSProperties}
          onAnimationEnd={(e) => {
            if (e.target !== e.currentTarget || ignoreAnimEnd.current) return;
            onAnimEnd();
          }}
        >
          <div className={cn("relative origin-bottom", hibernating ? "pet-rock-breathe-slow" : asleep ? "pet-rock-breathe-slow" : "pet-rock-breathe")}>
            <div
              key={turnKey}
              className={cn("pet-rock-turn relative w-full", facingFlip && "pet-rock-face-flip")}
              style={{ aspectRatio: `${SPRITE_W} / ${SPRITE_H}` }}
            >
              {/* Warm window-side rim light (from the top-left in stage space; flip with the sprite). */}
              <span
                className="pet-rock-rim-light pointer-events-none absolute inset-0 mix-blend-screen"
                style={{
                  background: facingFlip
                    ? "radial-gradient(120% 80% at 82% 28%, rgb(255 236 180 / 0.34), transparent 55%)"
                    : "radial-gradient(120% 80% at 18% 28%, rgb(255 236 180 / 0.34), transparent 55%)",
                  opacity: dayPart === "night" ? 0.2 : dayPart === "dusk" ? 0.45 : 0.55,
                  maskImage: `url(${maskSrc})`,
                  WebkitMaskImage: `url(${maskSrc})`,
                  maskSize: "100% 100%",
                  WebkitMaskSize: "100% 100%",
                }}
                aria-hidden
              />
              <div className={cn("absolute inset-0", hibernating && "pet-rock-curled-body")} style={spriteStyle}>
                {body()}

                {hibernating && !wet && mode === "watercolor" && facing === "front" ? (
                  <div
                    className="pet-rock-cracks absolute inset-0"
                    style={{ maskImage: `url(${shownSrc})`, WebkitMaskImage: `url(${shownSrc})`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }}
                  >
                    <CracksArt />
                  </div>
                ) : null}

                {eyes ? (
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
                    {eyes.map(([x, y, w, h], i) => (
                      <g key={i} className={cn("pet-rock-lid", `pet-rock-lid-${lid}`)} style={{ animationDelay: `${i * 0.04}s` }}>
                        <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.7} ry={h * 0.62} className="pet-rock-lid-skin" />
                        <path
                          d={`M${x - w * 0.05} ${y + h * 0.62} Q${x + w / 2} ${y + h * 0.86} ${x + w * 1.05} ${y + h * 0.62}`}
                          className="fill-none stroke-indigo-950/80"
                          strokeWidth="0.9"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      </g>
                    ))}
                  </svg>
                ) : null}

                {mode === "watercolor" && facing === "front" ? (
                  <div className="pet-rock-mouth absolute" style={{ left: "43%", top: "54.5%", width: "16%", height: "9%" }} aria-hidden>
                    <MouthArt />
                  </div>
                ) : null}

                {showSvgTrait ? (
                  <div className={cn("pointer-events-none absolute inset-0", stage === "little" ? "pet-rock-sprout" : "")} aria-hidden>
                    <TraitArt trait={trait} />
                  </div>
                ) : null}
              </div>

              {outfit?.head ? (
                <div className="pointer-events-none absolute inset-0" aria-hidden>
                  <OutfitArt item={outfit.head} narrowHat={narrowHat} />
                </div>
              ) : null}
              {outfit?.neck && !(hideFaceAccessories && outfit.neck === "glasses") ? (
                <div className="pointer-events-none absolute inset-0" aria-hidden>
                  <OutfitArt item={outfit.neck} narrowHat={narrowHat} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {asleep || hibernating ? (
        <span className="pet-rock-zzz pointer-events-none absolute -top-[6%] right-[4%] font-heading text-lg font-semibold text-indigo-400/80 italic" aria-hidden>
          z<span className="text-base">z</span>
          <span className="text-sm">z</span>
        </span>
      ) : null}
    </div>
  );
}
