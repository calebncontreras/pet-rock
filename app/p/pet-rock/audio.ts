// Free, local audio only: the browser's speech synthesis and the Web Audio API. No files, no services.

import { mulberry32 } from "./game";

let sharedContext: AudioContext | null = null;
function audioContext() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  sharedContext ??= new Ctor();
  if (sharedContext.state === "suspended") void sharedContext.resume();
  return sharedContext;
}

/** Voices load asynchronously in some browsers; touching the list early makes the first chant use a real voice. */
export function primeVoices() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.getVoices();
}

function hum(soft: boolean) {
  const ctx = audioContext();
  if (!ctx) return;
  const peak = soft ? 0.025 : 0.04;
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  for (const freq of [110, 164.8]) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 5);
  }
  for (let i = 0; i < 3; i++) {
    const t = ctx.currentTime + i * 1.6;
    master.gain.linearRampToValueAtTime(peak, t + 0.6);
    master.gain.linearRampToValueAtTime(0, t + 1.5);
  }
}

/** "sleep… sleep… sleep…": three slow, low, quiet utterances, or a soft hum when speech isn't available. */
export function playSleepChant(soft: boolean) {
  if (typeof window === "undefined") return;
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined" || synth.getVoices().length === 0) {
    hum(soft);
    return;
  }
  synth.cancel();
  let failed = false;
  for (let i = 0; i < 3; i++) {
    const u = new SpeechSynthesisUtterance("sleep…");
    u.rate = 0.55;
    u.pitch = 0.6;
    u.volume = soft ? 0.25 : 0.4;
    u.onerror = () => {
      if (!failed) {
        failed = true;
        hum(soft);
      }
    };
    synth.speak(u);
  }
}

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

/** A short marimba-like melody (4–8 notes from a pentatonic scale), stable for a given seed. */
export function melodyFor(seed: number) {
  const rand = mulberry32(seed);
  const count = 4 + Math.floor(rand() * 5);
  return Array.from({ length: count }, () => PENTATONIC[Math.floor(rand() * PENTATONIC.length)]);
}

export const NOTE_SECONDS = 0.34;

export function playMelody(seed: number) {
  const ctx = audioContext();
  const notes = melodyFor(seed);
  if (!ctx) return notes.length * NOTE_SECONDS;
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + 0.05 + i * NOTE_SECONDS;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    gain.connect(ctx.destination);
    for (const [mult, level] of [
      [1, 1],
      [4, 0.25],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = mult === 1 ? "sine" : "triangle";
      osc.frequency.value = freq * mult;
      g.gain.value = level;
      osc.connect(g).connect(gain);
      osc.start(t);
      osc.stop(t + 0.65);
    }
  });
  return notes.length * NOTE_SECONDS;
}
