"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { cn } from "@/components/ui/cn";
import {
  needCopy,
  ROCK_FALLBACK_SRC,
  ROCK_NAME,
  ROCK_SRC,
  type Anim,
  type CushionSpot,
  type Need,
} from "./game";
import "./pet-rock.css";

const styles = {
  wobble: "pet-rock-wobble",
  action: "pet-rock-action",
  bounce: "pet-rock-bounce",
  wiggle: "pet-rock-wiggle",
  nibble: "pet-rock-nibble",
  try: "pet-rock-try",
  cheer: "pet-rock-cheer",
  shrug: "pet-rock-shrug",
  waddleBody: "pet-rock-waddle-body",
  stepLeft: "pet-rock-step-left",
  stepRight: "pet-rock-step-right",
  ping: "pet-rock-ping",
  cushion: "pet-rock-cushion",
} as const;

const cushionPlacement: Record<CushionSpot, CSSProperties> = {
  start: { left: "70%", bottom: "11%", transform: "rotate(0deg)" },
  target: { left: "9.5%", bottom: "11%", transform: "rotate(0deg)" },
  wall: { left: "83%", bottom: "13%", transform: "rotate(-14deg)" },
  flipped: { left: "70%", bottom: "11%", transform: "rotate(180deg)" },
  middle: { left: "57%", bottom: "4%", transform: "rotate(-8deg)" },
};

export function RoomScene({
  anim,
  animKey,
  cushion,
  ping,
  onAnimationEnd,
}: {
  anim: Anim;
  animKey: number;
  cushion: CushionSpot;
  ping: Need | null;
  onAnimationEnd: () => void;
}) {
  const [rockSrc, setRockSrc] = useState(ROCK_SRC);
  return (
    <div className="relative aspect-[16/11] w-full overflow-hidden rounded-brand border border-line bg-violet-50">
      <RoomBackdrop />

      <div
        className="absolute flex items-end justify-center rounded-brand border-2 border-dashed border-primary/50"
        style={{ left: "6.5%", bottom: "8%", width: "22%", height: "15%" }}
      >
        <span className="-mt-9 self-start rounded-full bg-white/90 px-3 text-base font-semibold text-primary">
          Cozy corner
        </span>
      </div>

      <Cushion spot={cushion} />

      <div className="absolute" style={{ left: "36%", bottom: "5%", width: "28%" }}>
        <div
          aria-hidden
          className="absolute -bottom-[3%] left-[12%] h-[7%] w-[76%] rounded-full bg-ink/15 blur-[2px]"
        />
        {ping ? <PingBubble need={ping} /> : null}
        <div className={anim === "idle" ? styles.wobble : undefined}>
          <div
            key={animKey}
            className={cn(styles.action, anim !== "idle" && styles[anim])}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) onAnimationEnd();
            }}
          >
            <RockArt
              src={rockSrc}
              waddling={anim === "try"}
              onError={() => setRockSrc(ROCK_FALLBACK_SRC)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Where the body copy is cut; the limb strips start a little higher so they overlap and hide the seam. */
const BODY_CUT = "84%";
const LIMB_TOP = "82%";

function RockArt({
  src,
  waddling,
  onError,
}: {
  src: string;
  waddling: boolean;
  onError: () => void;
}) {
  const imageProps = {
    src,
    width: 480,
    height: 483,
    unoptimized: true,
    draggable: false,
    onError,
    className: "h-auto w-full select-none",
  };

  // Clipped copies only exist mid-waddle, so the resting rock never shows clip seams.
  if (!waddling) {
    return <Image {...imageProps} alt={`${ROCK_NAME}, a teal clay pet rock`} priority />;
  }

  return (
    <div className={cn("relative", styles.waddleBody)}>
      <Image
        {...imageProps}
        alt={`${ROCK_NAME}, a teal clay pet rock`}
        style={{ clipPath: `inset(0 0 calc(100% - ${BODY_CUT}) 0)` }}
      />
      <Image
        {...imageProps}
        alt=""
        aria-hidden
        className={cn(imageProps.className, "absolute inset-0", styles.stepLeft)}
        style={{ clipPath: `inset(${LIMB_TOP} 50% 0 0)` }}
      />
      <Image
        {...imageProps}
        alt=""
        aria-hidden
        className={cn(imageProps.className, "absolute inset-0", styles.stepRight)}
        style={{ clipPath: `inset(${LIMB_TOP} 0 0 50%)` }}
      />
    </div>
  );
}

function Cushion({ spot }: { spot: CushionSpot }) {
  return (
    <div
      aria-hidden
      className={cn("absolute", styles.cushion)}
      style={{ width: "17%", height: "9%", ...cushionPlacement[spot] }}
    >
      <div className="relative h-full w-full rounded-[40%] border-2 border-rose-300 bg-rose-200 shadow-sm">
        <div className="absolute inset-x-[18%] top-[18%] h-[22%] rounded-full bg-rose-100" />
        <div className="absolute -left-[4%] top-1/2 size-[14%] -translate-y-1/2 rounded-full bg-rose-300" />
        <div className="absolute -right-[4%] top-1/2 size-[14%] -translate-y-1/2 rounded-full bg-rose-300" />
      </div>
    </div>
  );
}

function PingBubble({ need }: { need: Need }) {
  return (
    <div className="absolute bottom-[96%] left-[62%] z-10 w-max">
      <div
        className={cn(
          "relative flex items-center gap-2 rounded-2xl border-2 border-line-strong bg-white px-3 py-2 shadow-md",
          styles.ping,
        )}
      >
        <NeedIcon need={need} className="size-7" />
        <span className="text-base font-semibold text-ink">{needCopy[need].ping}</span>
        <span
          aria-hidden
          className="absolute -bottom-2 left-4 size-4 rotate-45 border-b-2 border-r-2 border-line-strong bg-white"
        />
      </div>
    </div>
  );
}

export function NeedIcon({ need, className }: { need: Need; className?: string }) {
  if (need === "water") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden>
        <path
          d="M12 2.5c3.6 4.6 6.5 8.3 6.5 11.7a6.5 6.5 0 0 1-13 0C5.5 10.8 8.4 7.1 12 2.5Z"
          className="fill-sky-400 stroke-sky-600"
          strokeWidth="1.2"
        />
        <path d="M9 14.5a3 3 0 0 0 2.5 3" className="stroke-white" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (need === "food") {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden>
        <path d="M5 13 9 7l6 1 4 6-3 5H8Z" className="fill-amber-300 stroke-amber-600" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M9 7l2 6 4-5M11 13l-3 6M11 13l8 1" className="stroke-amber-600" strokeWidth="0.9" fill="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M7 21v-7.5L5 10a1.4 1.4 0 0 1 2.4-1.4L9 11V4.5a1.4 1.4 0 0 1 2.8 0V10V3.5a1.4 1.4 0 0 1 2.8 0V10V5a1.4 1.4 0 0 1 2.8 0v10a6 6 0 0 1-3 5.2V21Z"
        className="fill-orange-100 stroke-orange-400"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M2.5 6.5 4 7.5M3 3.5l1.5 1.5M19.5 3l1.5-1" className="stroke-violet-500" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function RoomBackdrop() {
  return (
    <svg
      viewBox="0 0 800 550"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <rect width="800" height="370" className="fill-violet-100" />
      <g className="fill-violet-200/60">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={60 + i * 90} cy={i % 2 ? 90 : 60} r="6" />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={`b${i}`} cx={30 + i * 90} cy={i % 2 ? 200 : 170} r="6" />
        ))}
      </g>

      <rect y="370" width="800" height="180" className="fill-amber-100" />
      <g className="stroke-amber-200" strokeWidth="2">
        <line x1="0" y1="420" x2="800" y2="420" />
        <line x1="0" y1="480" x2="800" y2="480" />
      </g>
      <rect y="356" width="800" height="16" className="fill-white" />

      <rect x="320" y="60" width="180" height="150" rx="12" className="fill-white" />
      <rect x="332" y="72" width="156" height="126" rx="6" className="fill-sky-100" />
      <circle cx="450" cy="105" r="18" className="fill-amber-200" />
      <ellipse cx="375" cy="160" rx="34" ry="12" className="fill-white" />
      <rect x="406" y="72" width="8" height="126" className="fill-white" />
      <rect x="310" y="206" width="200" height="12" rx="6" className="fill-white" />

      <rect x="70" y="140" width="170" height="12" rx="6" className="fill-orange-200" />
      <rect x="88" y="96" width="18" height="44" rx="3" className="fill-teal-200" />
      <rect x="110" y="104" width="16" height="36" rx="3" className="fill-rose-200" />
      <rect x="130" y="92" width="20" height="48" rx="3" className="fill-sky-200" />
      <rect x="160" y="112" width="34" height="28" rx="14" className="fill-violet-200" />

      <rect x="640" y="300" width="56" height="70" rx="8" className="fill-orange-200" />
      <ellipse cx="652" cy="270" rx="18" ry="40" transform="rotate(-20 652 270)" className="fill-emerald-200" />
      <ellipse cx="686" cy="266" rx="18" ry="44" transform="rotate(18 686 266)" className="fill-emerald-200" />
      <ellipse cx="668" cy="250" rx="16" ry="50" className="fill-emerald-300/70" />

      <ellipse cx="410" cy="480" rx="230" ry="48" className="fill-rose-100" />
      <ellipse cx="410" cy="480" rx="190" ry="34" className="fill-none stroke-rose-200" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
    </svg>
  );
}
