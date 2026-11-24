// Code-drawn watercolor art. Muted Tailwind palette fills, wobbly edges from SVG turbulence filters, no image assets.

import type { ReactNode } from "react";
import { mulberry32, type FoodKind, type GiftKind, type OutfitId, type Trait } from "./game";

/** Shared filters, rendered once per page. */
export function WatercolorDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <filter id="pr-wash" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="pr-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="0.3" />
        </filter>
        <filter id="pr-crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="11" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.8" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="pr-paper">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="5" />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.3  0 0 0 0.55 -0.1" />
        </filter>
      </defs>
    </svg>
  );
}

export function PaperGrain({ className }: { className?: string }) {
  return (
    <svg className={className} aria-hidden preserveAspectRatio="none">
      <rect width="100%" height="100%" filter="url(#pr-paper)" />
    </svg>
  );
}

export function FoodArt({ kind }: { kind: FoodKind }) {
  if (kind === "moss") {
    return (
      <svg viewBox="0 0 40 30" className="h-full w-full overflow-visible" aria-hidden>
        <g filter="url(#pr-soft)">
          <ellipse cx="20" cy="22" rx="17" ry="6" className="fill-lime-700/20" />
          <circle cx="13" cy="16" r="8" className="fill-lime-500/80" />
          <circle cx="23" cy="13" r="9" className="fill-emerald-500/75" />
          <circle cx="29" cy="18" r="6.5" className="fill-lime-400/80" />
          <circle cx="18" cy="19" r="6" className="fill-emerald-400/70" />
        </g>
        <g className="fill-lime-100/80">
          <circle cx="20" cy="10" r="1.2" />
          <circle cx="12" cy="14" r="1" />
          <circle cx="28" cy="15" r="0.9" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 30" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">
        <ellipse cx="20" cy="24" rx="16" ry="4.5" className="fill-stone-700/20" />
        <ellipse cx="12" cy="18" rx="8" ry="6.5" className="fill-violet-300/85" />
        <ellipse cx="25" cy="17" rx="9" ry="7" className="fill-stone-300/90" />
        <ellipse cx="19" cy="11" rx="6" ry="5" className="fill-rose-200/90" />
      </g>
      <g className="fill-white/70">
        <circle cx="10" cy="15" r="1.3" />
        <circle cx="23" cy="13" r="1.4" />
        <circle cx="18" cy="9" r="1" />
      </g>
    </svg>
  );
}

export function WaterDishArt({ rippling }: { rippling: boolean }) {
  return (
    <svg viewBox="0 0 60 30" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">
        <ellipse cx="30" cy="20" rx="28" ry="9" className="fill-stone-400/40" />
        <ellipse cx="30" cy="16" rx="27" ry="10" className="fill-stone-200" />
        <ellipse cx="30" cy="15" rx="22" ry="7" className="fill-sky-300/80" />
        <ellipse cx="24" cy="13" rx="9" ry="2.4" className="fill-white/60" />
      </g>
      {rippling ? (
        <g className="pet-rock-ripple fill-none stroke-white/90" strokeWidth="1.2">
          <ellipse cx="30" cy="15" rx="6" ry="2" />
          <ellipse cx="30" cy="15" rx="12" ry="4" />
        </g>
      ) : null}
    </svg>
  );
}

/** Round, cushioned dog bed in two layers: the back of the ring and the cushion sit behind him, the front rim sits in front. */
export function DogBedBack() {
  return (
    <svg viewBox="0 0 100 50" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-wash)">
        <ellipse cx="50" cy="30" rx="49" ry="19" className="fill-stone-500/20" />
        <ellipse cx="50" cy="24" rx="48" ry="20" className="fill-rose-300/90" />
        <ellipse cx="50" cy="26" rx="34" ry="12" className="fill-amber-100" />
        <ellipse cx="44" cy="24" rx="16" ry="5" className="fill-white/50" />
      </g>
    </svg>
  );
}
export function DogBedFront() {
  return (
    <svg viewBox="0 0 100 50" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-wash)">
        <path d="M2 26 Q50 60 98 26 Q96 46 50 48 Q4 46 2 26 Z" className="fill-rose-300" />
        <path d="M14 34 Q50 52 86 34" className="fill-none stroke-rose-200/80" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function PouchArt() {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">
        <ellipse cx="20" cy="36" rx="14" ry="3" className="fill-stone-700/20" />
        <path d="M8 18 Q6 36 20 36 Q34 36 32 18 Q26 14 20 15 Q14 14 8 18 Z" className="fill-amber-200" />
        <path d="M12 16 Q20 8 28 16 Q20 19 12 16 Z" className="fill-amber-300" />
        <path d="M11 17 Q20 21 29 17" className="fill-none stroke-rose-400/80" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="16" cy="27" r="3" className="fill-stone-300" />
        <circle cx="23" cy="29" r="2.4" className="fill-stone-400/80" />
      </g>
    </svg>
  );
}

export function HatBoxArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">
        <ellipse cx="20" cy="36" rx="15" ry="3" className="fill-stone-700/20" />
        <path d="M6 18 L6 32 Q20 38 34 32 L34 18 Z" className="fill-teal-200" />
        <path d="M6 24 Q20 30 34 24 L34 27 Q20 33 6 27 Z" className="fill-rose-200" />
        <g style={{ transform: open ? "translate(4px,-6px) rotate(18deg)" : undefined, transformOrigin: "34px 16px", transition: "transform 0.4s" }}>
          <ellipse cx="20" cy="17" rx="15" ry="4.5" className="fill-teal-300" />
          <ellipse cx="20" cy="15.5" rx="4" ry="1.6" className="fill-rose-300" />
        </g>
      </g>
    </svg>
  );
}

/** Bite-only mouth: a soft painted shape that is hidden unless he is mid-bite. */
export function MouthArt() {
  return (
    <svg viewBox="0 0 40 24" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">
        <ellipse cx="20" cy="12" rx="16" ry="10" className="fill-indigo-950/80" />
        <ellipse cx="20" cy="17" rx="9" ry="4.5" className="fill-rose-400/80" />
        <ellipse cx="20" cy="12" rx="16" ry="10" className="fill-none stroke-indigo-900/50" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function CracksArt() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden>
      <g className="fill-none stroke-stone-600/60" strokeWidth="0.6" strokeLinecap="round" filter="url(#pr-crayon)">
        <path d="M30 30 L36 38 L33 46 L40 52" />
        <path d="M62 34 L58 42 L64 50" />
        <path d="M45 62 L52 68 L48 76 L55 82" />
        <path d="M24 66 L30 72" />
        <path d="M70 64 L66 72 L72 78" />
      </g>
    </svg>
  );
}

const TRAIT_ART: Record<Trait, ReactNode> = {
  antlers: (
    <g className="fill-none stroke-amber-700/85" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M34 30 Q31 18 25 9 M30 20 Q24 18 21 13 M28 14 Q30 8 33 5" />
      <path d="M66 30 Q69 18 75 9 M70 20 Q76 18 79 13 M72 14 Q70 8 67 5" />
    </g>
  ),
  horns: (
    <g className="fill-amber-50 stroke-stone-400/70" strokeWidth="0.8">
      <path d="M30 30 Q29 20 34 13 Q37 22 37 30 Z" />
      <path d="M70 30 Q71 20 66 13 Q63 22 63 30 Z" />
    </g>
  ),
  fur: (
    <g className="fill-amber-50/95">
      <circle cx="50" cy="25" r="7" />
      <circle cx="44" cy="27" r="5" />
      <circle cx="56" cy="27" r="5" />
      <circle cx="47" cy="21" r="4" />
      <circle cx="54" cy="21" r="4" />
    </g>
  ),
  flower: (
    <g>
      <path d="M50 30 Q49 22 51 15" className="fill-none stroke-lime-600" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="46" cy="24" rx="3.2" ry="1.6" transform="rotate(-25 46 24)" className="fill-lime-500/80" />
      <g className="fill-rose-200">
        <circle cx="51" cy="10" r="3" />
        <circle cx="55" cy="13.5" r="3" />
        <circle cx="51" cy="17" r="3" />
        <circle cx="47" cy="13.5" r="3" />
      </g>
      <circle cx="51" cy="13.5" r="2.2" className="fill-amber-300" />
    </g>
  ),
};

/** Code-drawn trait, used as the small sprout at "little" and as a fallback at "grown". Coordinates are % of the sprite canvas. */
export function TraitArt({ trait }: { trait: Trait }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">{TRAIT_ART[trait]}</g>
    </svg>
  );
}

/**
 * Outfits drawn in sprite-canvas % coordinates (the head top sits near y=20, the eyes near y=38–52).
 * Later: subscription items. No shop UI is built.
 */
function outfitShapes(item: OutfitId, narrowHat: boolean) {
  const hatX = narrowHat ? { l: 37, r: 63 } : { l: 26, r: 74 };
  const art: Record<OutfitId, ReactNode> = {
    beanie: (
      <g>
        <path d={`M${hatX.l} 27 Q${hatX.l} 9 50 8 Q${hatX.r} 9 ${hatX.r} 27 Z`} className="fill-rose-300/95" />
        <rect x={hatX.l - 1} y="23" width={hatX.r - hatX.l + 2} height="6" rx="3" className="fill-rose-400/90" />
        <circle cx="50" cy="7" r="4" className="fill-amber-50" />
        <g className="stroke-rose-200/80" strokeWidth="0.8">
          {[0.3, 0.5, 0.7].map((f) => (
            <path key={f} d={`M${hatX.l + (hatX.r - hatX.l) * f} 12 V24`} />
          ))}
        </g>
      </g>
    ),
    crown: (
      <g>
        <path d="M27 24 Q50 30 73 24" className="fill-none stroke-lime-600/80" strokeWidth="1.4" />
        {[29, 37, 45, 53, 61, 69].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={24 + (i % 2 ? 1.6 : 0)} r="3" className={i % 3 === 0 ? "fill-rose-200" : i % 3 === 1 ? "fill-amber-200" : "fill-sky-200"} />
            <circle cx={x} cy={24 + (i % 2 ? 1.6 : 0)} r="1" className="fill-amber-400" />
          </g>
        ))}
      </g>
    ),
    hood: (
      <g>
        <path d="M17 50 Q12 12 50 8 Q88 12 83 50 L75 50 Q77 30 50 29 Q23 30 25 50 Z" className="fill-amber-300/95" />
        <path d="M30 14 Q50 9 70 14" className="fill-none stroke-amber-100/80" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M24 31 Q50 25 76 31" className="fill-none stroke-amber-500/80" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
    scarf: (
      <g>
        <path d="M22 60 Q50 70 78 60 L78 67 Q50 77 22 67 Z" className="fill-sky-300/95" />
        <path d="M62 66 L66 84 L72 82 L69 65 Z" className="fill-sky-400/90" />
        <g className="stroke-white/70" strokeWidth="0.9">
          <path d="M34 63 V70 M46 65 V72 M58 64 V71" />
        </g>
      </g>
    ),
    bowtie: (
      <g>
        <path d="M44 60 L36 55 L36 67 Z" className="fill-rose-400/90" />
        <path d="M56 60 L64 55 L64 67 Z" className="fill-rose-400/90" />
        <circle cx="50" cy="61" r="3" className="fill-rose-500/90" />
      </g>
    ),
    glasses: (
      <g className="fill-white/15 stroke-stone-700/80" strokeWidth="1.3">
        <circle cx="43" cy="45" r="8" />
        <circle cx="60" cy="46" r="8" />
        <path d="M51 45 Q51.5 43 52 45" className="fill-none" />
      </g>
    ),
  };
  return art[item];
}

export function OutfitArt({ item, narrowHat }: { item: OutfitId; narrowHat: boolean }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">{outfitShapes(item, narrowHat)}</g>
    </svg>
  );
}

/** Small icon-sized outfit preview for the drawer. */
export function OutfitIcon({ item }: { item: OutfitId }) {
  const viewBox = { beanie: "20 0 60 34", crown: "22 16 56 16", hood: "10 6 80 44", scarf: "18 54 64 34", bowtie: "32 50 36 22", glasses: "32 34 38 22" }[item];
  return (
    <svg viewBox={viewBox} className="h-full w-full" aria-hidden>
      <g filter="url(#pr-soft)">
        {outfitShapes(item, false)}
      </g>
    </svg>
  );
}
function jitter(rand: () => number, amount: number) {
  return (rand() - 0.5) * amount;
}

/** Procedural crayon doodle of you, him, the bed, or the sun. A little different for every seed. */
export function SketchDoodle({ seed }: { seed: number }) {
  const rand = mulberry32(seed);
  const subject = (["you", "him", "bed", "sun"] as const)[Math.floor(rand() * 4)];
  const j = (n: number) => n + jitter(rand, 3);
  const pass = (d: string, cls: string, i: number, k: number) => (
    <path key={`${k}-${i}`} d={d} className={`fill-none ${cls}`} strokeWidth={2.2 - i * 0.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.85 - i * 0.25} />
  );
  const strokes: Array<[string, string]> = [];
  if (subject === "sun") {
    strokes.push([`M${j(50)} ${j(30)} m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0`, "stroke-amber-400"]);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + rand() * 0.2;
      strokes.push([`M${50 + Math.cos(a) * 19} ${30 + Math.sin(a) * 19} L${50 + Math.cos(a) * j(28)} ${30 + Math.sin(a) * j(28)}`, "stroke-orange-400"]);
    }
  } else if (subject === "bed") {
    strokes.push([`M${j(18)} ${j(40)} Q50 ${j(60)} ${j(82)} ${j(40)} Q50 ${j(22)} ${j(18)} ${j(40)}`, "stroke-rose-400"]);
    strokes.push([`M${j(30)} ${j(40)} Q50 ${j(50)} ${j(70)} ${j(40)}`, "stroke-amber-400"]);
    strokes.push([`M60 ${j(22)} l6 0 l-6 6 l6 0`, "stroke-sky-500"]);
  } else if (subject === "him") {
    strokes.push([`M${j(30)} ${j(50)} Q${j(28)} ${j(18)} 50 ${j(16)} Q${j(72)} ${j(18)} ${j(70)} ${j(50)} Q50 ${j(56)} ${j(30)} ${j(50)}`, "stroke-teal-500"]);
    strokes.push([`M${j(42)} 28 v8 M${j(57)} 28 v8`, "stroke-indigo-500"]);
    for (let k = 0; k < 6; k++) strokes.push([`M${30 + rand() * 38} ${22 + rand() * 26} l1 1`, "stroke-indigo-400"]);
  } else {
    strokes.push([`M${j(50)} ${j(22)} m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0`, "stroke-orange-300"]);
    strokes.push([`M46 ${j(24)} Q50 ${j(28)} 54 ${j(24)}`, "stroke-rose-400"]);
    strokes.push([`M50 30 L${j(50)} 46 M${j(38)} 36 L50 34 L${j(62)} 36 M50 46 L${j(42)} 56 M50 46 L${j(58)} 56`, "stroke-sky-500"]);
  }
  strokes.push([`M${j(10)} ${j(58)} Q50 ${j(54)} ${j(90)} ${j(58)}`, "stroke-lime-500"]);
  const label = { you: "you", him: "him", bed: "the bed", sun: "the sun" }[subject];
  return (
    <svg viewBox="0 0 100 64" className="h-full w-full" role="img" aria-label={`A crayon sketch of ${label}`}>
      <rect x="2" y="2" width="96" height="60" rx="3" className="fill-amber-50 stroke-stone-300" strokeWidth="0.8" />
      <g filter="url(#pr-crayon)">{strokes.flatMap(([d, cls], k) => [0, 1].map((i) => pass(d, cls, i, k)))}</g>
    </svg>
  );
}

export function MusicNoteArt() {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)" className="fill-indigo-400/85">
        <ellipse cx="13" cy="30" rx="6" ry="4.5" transform="rotate(-20 13 30)" />
        <ellipse cx="29" cy="26" rx="6" ry="4.5" transform="rotate(-20 29 26)" />
        <path d="M17 29 L17 8 L33 4 L33 25 L31 25 L31 7 L19 10 L19 29 Z" />
      </g>
    </svg>
  );
}

/** Gift illustration for the gift card, keepsake shelf, and terrarium decorations. */
export function GiftArt({ kind, seed, small = false }: { kind: GiftKind; seed: number; small?: boolean }) {
  if (kind === "sketch") return <SketchDoodle seed={seed} />;
  if (kind === "song") return <MusicNoteArt />;
  if (kind === "sketchSong") {
    return (
      <div className="relative h-full w-full">
        <SketchDoodle seed={seed} />
        <div className="absolute -right-[4%] -top-[8%] h-[45%] w-[30%]">
          <MusicNoteArt />
        </div>
      </div>
    );
  }
  const rand = mulberry32(seed);
  const art: Record<Exclude<GiftKind, "sketch" | "song" | "sketchSong">, ReactNode> = {
    rock: (
      <g>
        <ellipse cx="50" cy="56" rx="26" ry="7" className="fill-stone-700/15" />
        <path d="M26 50 Q24 30 48 28 Q74 28 76 48 Q74 58 50 58 Q28 58 26 50 Z" className="fill-stone-300" />
        <path d="M34 36 Q46 30 60 33" className="fill-none stroke-white/70" strokeWidth="2" strokeLinecap="round" />
        {Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={34 + rand() * 32} cy={36 + rand() * 16} r={1 + rand() * 1.4} className={i % 2 ? "fill-sky-500/60" : "fill-white/70"} />
        ))}
      </g>
    ),
    flower: (
      <g>
        <path d="M50 60 Q48 44 51 28" className="fill-none stroke-lime-600" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="44" cy="46" rx="6" ry="2.6" transform="rotate(-30 44 46)" className="fill-lime-500/80" />
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return <ellipse key={i} cx={51 + Math.cos(a) * 7} cy={24 + Math.sin(a) * 7} rx="5" ry="3.2" transform={`rotate(${(a * 180) / Math.PI} ${51 + Math.cos(a) * 7} ${24 + Math.sin(a) * 7})`} className="fill-rose-200" />;
        })}
        <circle cx="51" cy="24" r="4" className="fill-amber-300" />
      </g>
    ),
    bouquet: (
      <g>
        {[
          [36, 26, "fill-rose-200"],
          [50, 20, "fill-amber-200"],
          [64, 26, "fill-sky-200"],
          [44, 34, "fill-violet-200"],
          [58, 34, "fill-rose-300"],
        ].map(([x, y, cls], i) => (
          <g key={i}>
            <path d={`M${x} ${y} Q${(Number(x) + 50) / 2} 44 50 54`} className="fill-none stroke-lime-600/80" strokeWidth="1.4" />
            <circle cx={Number(x)} cy={Number(y)} r="6" className={String(cls)} />
            <circle cx={Number(x)} cy={Number(y)} r="2" className="fill-amber-400/80" />
          </g>
        ))}
        <path d="M43 50 L57 50 L54 60 L46 60 Z" className="fill-amber-100 stroke-amber-300" strokeWidth="0.8" />
        <path d="M44 52 Q50 56 56 52" className="fill-none stroke-rose-400" strokeWidth="1.6" />
      </g>
    ),
    sandArt: (
      <g>
        <rect x="22" y="18" width="56" height="42" rx="4" className="fill-amber-50 stroke-amber-300" strokeWidth="1.2" />
        <path d={`M24 ${46 + rand() * 4} Q40 ${36 + rand() * 6} 52 ${44 + rand() * 4} T76 ${40 + rand() * 6} V58 H24 Z`} className="fill-amber-200" />
        <path d={`M24 ${52 + rand() * 3} Q44 ${46 + rand() * 4} 60 ${52 + rand() * 3} T76 ${50 + rand() * 3} V58 H24 Z`} className="fill-orange-200" />
        <path d={`M24 ${56} Q48 ${52 + rand() * 3} 76 56 V58 H24 Z`} className="fill-rose-200" />
        <path d={`M34 ${30 + rand() * 6} q8 -8 16 0 q8 8 16 0`} className="fill-none stroke-sky-400/70" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    ),
    show: (
      <g>
        <rect x="18" y="16" width="64" height="44" rx="3" className="fill-amber-50" />
        <path d="M18 16 H82 V22 Q66 28 50 22 Q34 28 18 22 Z" className="fill-rose-400/90" />
        <path d="M18 22 Q26 40 22 60 H18 Z M82 22 Q74 40 78 60 H82 Z" className="fill-rose-300/90" />
        <ellipse cx="50" cy="56" rx="18" ry="3" className="fill-amber-200" />
        <path d="M44 54 Q42 40 50 38 Q58 40 56 54 Z" className="fill-teal-400/80" />
        <path d="M30 30 l2 4 l4 1 l-4 1 l-2 4 l-2 -4 l-4 -1 l4 -1 Z" className="fill-amber-300" />
      </g>
    ),
    eggPebble: (
      <g>
        <ellipse cx="50" cy="58" rx="20" ry="5" className="fill-stone-700/15" />
        <ellipse cx="50" cy="44" rx="18" ry="15" className="fill-stone-300" />
        <path d="M40 38 Q48 33 58 36" className="fill-none stroke-white/70" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  };
  return (
    <svg viewBox={small ? "14 10 72 54" : "0 0 100 66"} className="h-full w-full overflow-visible" aria-hidden>
      <g filter="url(#pr-soft)">{art[kind]}</g>
    </svg>
  );
}

export function HeartArt() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3 5 6.4 5c2.1 0 3.6 1.2 4.6 2.7C12 6.2 13.5 5 15.6 5 19 5 21 8.4 19.6 11.7 17.5 16.4 12 21 12 21Z" className="fill-rose-300/90" filter="url(#pr-soft)" />
    </svg>
  );
}

export function SparkleArt() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden>
      <path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" className="fill-amber-200" />
    </svg>
  );
}
