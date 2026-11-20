"use client";

import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/cn";
import { Input, Textarea } from "@/components/ui/input";

type Client = {
  firstName: string;
  coach: string;
  week: number;
  lastBodyweightLb: number;
};

type Rating = 1 | 2 | 3 | 4 | 5;

type CheckIn = {
  energy: Rating | null;
  sleepHours: string;
  bodyweight: string;
  notes: string;
};

const energyOptions: { value: Rating; label: string }[] = [
  { value: 1, label: "Very low" },
  { value: 2, label: "Low" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Great" },
];

const empty: CheckIn = { energy: null, sleepHours: "", bodyweight: "", notes: "" };

type Errors = Partial<Record<keyof CheckIn, string>>;

function validate(v: CheckIn): Errors {
  const errors: Errors = {};
  if (!v.energy) errors.energy = "Pick the option that best fits your week.";
  const sleep = Number(v.sleepHours);
  if (!v.sleepHours || Number.isNaN(sleep) || sleep < 0 || sleep > 14) {
    errors.sleepHours = "Enter your average hours of sleep, between 0 and 14.";
  }
  const weight = Number(v.bodyweight);
  if (!v.bodyweight || Number.isNaN(weight) || weight < 60 || weight > 500) {
    errors.bodyweight = "Enter your bodyweight in pounds.";
  }
  return errors;
}

export function CheckInForm({ client }: { client: Client }) {
  const [values, setValues] = useState<CheckIn>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"editing" | "submitting" | "submitted">(
    "editing",
  );

  function update<K extends keyof CheckIn>(key: K, value: CheckIn[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setStatus("submitting");
    // Simulated network delay; prototypes never send data anywhere.
    setTimeout(() => setStatus("submitted"), 700);
  }

  if (status === "submitted") {
    const delta = Number(values.bodyweight) - client.lastBodyweightLb;
    const energy = energyOptions.find((o) => o.value === values.energy)?.label;
    return (
      <Card className="border-primary/30" role="status" aria-live="polite">
        <div className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-3xl text-primary-foreground"
          >
            ✓
          </span>
          <div>
            <CardTitle>Check-in sent. Nice work this week.</CardTitle>
            <CardDescription>
              {client.coach} will review it and reply within one business day.
            </CardDescription>
          </div>
        </div>

        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          <Summary label="Energy" value={energy ?? "—"} />
          <Summary label="Average sleep" value={`${values.sleepHours} hrs`} />
          <Summary
            label="Bodyweight"
            value={`${values.bodyweight} lb`}
            detail={`${delta >= 0 ? "+" : ""}${delta.toFixed(1)} lb since last week`}
          />
        </dl>

        {values.notes ? (
          <div className="mt-6 rounded-brand bg-surface p-5">
            <p className="text-sm font-semibold uppercase tracking-wider text-ink-subtle">
              Your note to {client.coach}
            </p>
            <p className="mt-2 whitespace-pre-line">{values.notes}</p>
          </div>
        ) : null}

        <div className="mt-8">
          <Button
            variant="secondary"
            onClick={() => {
              setValues(empty);
              setStatus("editing");
            }}
          >
            Start a new check-in
          </Button>
        </div>
      </Card>
    );
  }

  const submitting = status === "submitting";

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate className="space-y-10">
        <fieldset aria-describedby={errors.energy ? "energy-error" : undefined}>
          <legend className="text-base font-semibold text-ink">
            How was your energy this week?
          </legend>
          <p className="mt-1 text-base text-ink-muted">
            Think about workouts and everyday life.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {energyOptions.map((o) => {
              const selected = values.energy === o.value;
              return (
                <label
                  key={o.value}
                  className={cn(
                    "flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-brand border-2 px-3 py-2 text-center transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary",
                    selected
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-line hover:border-line-strong",
                  )}
                >
                  <input
                    type="radio"
                    name="energy"
                    value={o.value}
                    checked={selected}
                    onChange={() => update("energy", o.value)}
                    className="sr-only"
                  />
                  <span className="text-xl font-semibold">{o.value}</span>
                  <span className="text-sm font-medium">{o.label}</span>
                </label>
              );
            })}
          </div>
          {errors.energy ? (
            <p id="energy-error" className="mt-2 text-base font-medium text-danger">
              {errors.energy}
            </p>
          ) : null}
        </fieldset>

        <div className="grid gap-8 sm:grid-cols-2">
          <Input
            label="Average sleep per night"
            hint="Hours, a rough estimate is fine."
            inputMode="decimal"
            placeholder="7.5"
            value={values.sleepHours}
            onChange={(e) => update("sleepHours", e.target.value)}
            error={errors.sleepHours}
          />
          <Input
            label="Bodyweight (lb)"
            hint={`Last week: ${client.lastBodyweightLb} lb`}
            inputMode="decimal"
            placeholder="152.0"
            value={values.bodyweight}
            onChange={(e) => update("bodyweight", e.target.value)}
            error={errors.bodyweight}
          />
        </div>

        <Textarea
          label="Notes for your coach (optional)"
          hint="Wins, aches, schedule changes, questions about your program."
          placeholder="Hit all three sessions. Left knee felt a little stiff on split squats."
          value={values.notes}
          onChange={(e) => update("notes", e.target.value)}
        />

        <div className="flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <Badge tone="neutral">Week {client.week} check-in</Badge>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? "Sending…" : "Send check-in"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Summary({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-brand border border-line p-4">
      <dt className="text-sm font-semibold uppercase tracking-wider text-ink-subtle">
        {label}
      </dt>
      <dd className="mt-1 font-heading text-2xl font-semibold">{value}</dd>
      {detail ? <dd className="text-base text-ink-muted">{detail}</dd> : null}
    </div>
  );
}
