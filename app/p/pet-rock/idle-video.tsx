"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/components/ui/cn";
import { CLAY_IDLE_VIDEO_SRC, CLAY_SRC } from "./game";

/** Region of the 960×960 idle video that holds the rock (with a little padding), matching the still's framing. */
const CROP = { x: 146, y: 158, w: 697, h: 709 };
const OUT_W = 420;
const OUT_H = Math.round((OUT_W * CROP.h) / CROP.w);

/**
 * The idle loop is an opaque MP4 on a sage backdrop. Each frame is drawn to a canvas and every
 * backdrop-coloured pixel connected to the frame edge is made transparent. Flooding from the
 * edge (instead of keying every pixel) keeps the warm white speckles and eye whites that sit
 * inside the rock.
 */
function keyOutBackdrop(data: Uint8ClampedArray, w: number, h: number, bgLike: Uint8Array, seen: Uint8Array, stack: Int32Array) {
  const n = w * h;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const yellow = (r + g) / 2 - b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    bgLike[i] = yellow >= 14 || (max - min < 30 && lum < 150) ? 1 : 0;
  }

  seen.fill(0);
  let top = 0;
  const seed = (i: number) => {
    if (bgLike[i] && !seen[i]) {
      seen[i] = 1;
      stack[top++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    seed(x);
    seed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    seed(y * w);
    seed(y * w + w - 1);
  }
  while (top > 0) {
    const i = stack[--top];
    const x = i % w;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (i >= w) seed(i - w);
    if (i < n - w) seed(i + w);
  }

  for (let i = 0; i < n; i++) {
    const p = i * 4 + 3;
    if (seen[i]) {
      data[p] = 0;
    } else {
      const x = i % w;
      const edge =
        (x > 0 && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || (i >= w && seen[i - w]) || (i < n - w && seen[i + w]);
      if (edge) data[p] = 150;
    }
  }
}

export function KeyedIdleVideo({
  hidden,
  onReady,
  onFail,
}: {
  hidden: boolean;
  onReady: () => void;
  onFail: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ onReady, onFail });

  useEffect(() => {
    callbacks.current = { onReady, onFail };
  });

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!video || !canvas || !ctx) {
      callbacks.current.onFail();
      return;
    }

    const n = OUT_W * OUT_H;
    const bgLike = new Uint8Array(n);
    const seen = new Uint8Array(n);
    const stack = new Int32Array(n);
    let stopped = false;
    let ready = false;
    let rafId = 0;

    const draw = () => {
      if (stopped) return;
      if (video.readyState >= 2) {
        ctx.drawImage(video, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, OUT_W, OUT_H);
        const frame = ctx.getImageData(0, 0, OUT_W, OUT_H);
        keyOutBackdrop(frame.data, OUT_W, OUT_H, bgLike, seen, stack);
        ctx.putImageData(frame, 0, 0);
        if (!ready) {
          ready = true;
          callbacks.current.onReady();
        }
      }
      schedule();
    };
    const schedule = () => {
      if ("requestVideoFrameCallback" in video) {
        video.requestVideoFrameCallback(draw);
      } else {
        rafId = requestAnimationFrame(draw);
      }
    };

    video.muted = true;
    video.play().then(schedule, () => callbacks.current.onFail());

    return () => {
      stopped = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <video
        ref={videoRef}
        src={CLAY_IDLE_VIDEO_SRC}
        poster={CLAY_SRC}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden
        onError={() => callbacks.current.onFail()}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
      <canvas
        ref={canvasRef}
        width={OUT_W}
        height={OUT_H}
        aria-hidden
        className={cn("block h-auto w-full", hidden && "hidden")}
      />
    </>
  );
}
