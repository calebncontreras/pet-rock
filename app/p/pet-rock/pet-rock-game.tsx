"use client";

import { useEffect, useReducer, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import {
  currentPing,
  initialState,
  NEED_AT,
  needCopy,
  NEEDS,
  reducer,
  rollTeachAttempt,
  ROCK_NAME,
  type Need,
} from "./game";
import { NeedIcon, RoomScene } from "./room-scene";

const TEACH_THINK_MS = 1000;

const laterSkills = ["Make arts and crafts", "Read a book"];

export function PetRockGame() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const teachTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(
    () => () => {
      if (teachTimer.current) clearTimeout(teachTimer.current);
    },
    [],
  );

  const ping = currentPing(state.meters);

  function teach() {
    if (state.teaching) return;
    const outcome = rollTeachAttempt(state.skill);
    dispatch({ type: "teachStart" });
    teachTimer.current = setTimeout(
      () => dispatch({ type: "teachResult", ...outcome }),
      TEACH_THINK_MS,
    );
  }

  function pickRearrange() {
    dispatch({ type: "pickSkill" });
    teach();
  }

  function reset() {
    if (teachTimer.current) clearTimeout(teachTimer.current);
    dispatch({ type: "reset" });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          <RoomScene
            anim={state.anim}
            animKey={state.animKey}
            cushion={state.cushion}
            ping={ping}
            onAnimationEnd={() => dispatch({ type: "animDone" })}
          />
          <p role="status" aria-live="polite" className="min-h-[1.65em] text-ink-muted">
            {state.status}
          </p>
        </div>

        <Card className="space-y-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-xl">{ROCK_NAME}&rsquo;s needs</CardTitle>
            {ping ? (
              <Badge tone="warning">{needCopy[ping].ping}</Badge>
            ) : (
              <Badge tone="success">Content</Badge>
            )}
          </div>
          <ul className="space-y-5">
            {NEEDS.map((need) => (
              <NeedRow
                key={need}
                need={need}
                value={state.meters[need]}
                pinging={ping === need}
                disabled={state.teaching}
                onCare={() => dispatch({ type: "care", need })}
              />
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-5 sm:p-6">
          <div>
            <CardTitle className="text-xl">Teach {ROCK_NAME}</CardTitle>
            <CardDescription>
              Rocks learn slowly. Expect a lot of wrong tries before it clicks.
            </CardDescription>
          </div>

          {state.skillPicked ? (
            <SkillPanel
              progress={state.skill.progress}
              tries={state.skill.tries}
              successes={state.skill.successes}
              teaching={state.teaching}
              onTry={teach}
            />
          ) : (
            <div className="space-y-3">
              <p className="font-semibold">Pick a skill to teach</p>
              <Button className="w-full" onClick={pickRearrange}>
                <span className="flex-1 text-left">Rearrange the room</span>
                <span aria-hidden>→</span>
              </Button>
              {laterSkills.map((skill) => (
                <Button key={skill} variant="secondary" className="w-full" disabled>
                  <span className="flex-1 text-left">{skill}</span>
                  <Badge>Later</Badge>
                </Button>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-4 sm:p-6">
          <CardTitle className="text-xl">What {ROCK_NAME} has learned</CardTitle>
          <ol className="space-y-3" aria-label="Learning log, newest first">
            {state.log.map((entry) => (
              <li key={entry.id} className="flex gap-3">
                <span
                  aria-hidden
                  className={cn(
                    "mt-2.5 size-2.5 shrink-0 rounded-full",
                    entry.kind === "learned" && "bg-primary",
                    entry.kind === "tried" && "bg-warning",
                    entry.kind === "note" && "bg-line-strong",
                  )}
                />
                <p>
                  <span className="font-semibold">Day {entry.day}:</span> {entry.text}
                </p>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button variant="secondary" onClick={reset}>
          Start over
        </Button>
      </div>
    </div>
  );
}

function NeedRow({
  need,
  value,
  pinging,
  disabled,
  onCare,
}: {
  need: Need;
  value: number;
  pinging: boolean;
  disabled: boolean;
  onCare: () => void;
}) {
  const copy = needCopy[need];
  const low = value < NEED_AT;
  const rounded = Math.round(value);
  return (
    <li className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-semibold">
          <NeedIcon need={need} className="size-6" />
          {copy.label}
        </span>
        <span className={cn("tabular-nums", low ? "font-semibold text-warning" : "text-ink-muted")}>
          {rounded}%
        </span>
      </div>
      <div
        role="meter"
        aria-label={`${copy.label} level`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        className="h-3 overflow-hidden rounded-full border border-line bg-surface"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-out",
            low ? "bg-warning" : "bg-primary",
          )}
          style={{ width: `${value}%` }}
        />
      </div>
      <Button
        variant={pinging ? "primary" : "secondary"}
        className="w-full"
        disabled={disabled}
        onClick={onCare}
      >
        {copy.action}
      </Button>
    </li>
  );
}

function SkillPanel({
  progress,
  tries,
  successes,
  teaching,
  onTry,
}: {
  progress: number;
  tries: number;
  successes: number;
  teaching: boolean;
  onTry: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">Rearrange the room</p>
        {successes > 0 ? <Badge tone="success">Learned</Badge> : <Badge tone="primary">Learning</Badge>}
      </div>
      <p className="text-ink-muted">
        Goal: slide the cushion into the cozy corner.
      </p>
      <div className="space-y-2">
        <div className="flex justify-between gap-3">
          <span>Learning</span>
          <span className="font-semibold tabular-nums">{progress}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Learning progress for Rearrange the room"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-3 overflow-hidden rounded-full border border-line bg-surface"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-ink-muted">
          Got it right {successes} of {tries} {tries === 1 ? "try" : "tries"}
        </p>
      </div>
      <Button className="w-full" onClick={onTry} disabled={teaching}>
        {teaching ? `${ROCK_NAME} is trying…` : "Try again"}
      </Button>
    </div>
  );
}
