export type PrototypeStatus = "draft" | "in-review" | "approved" | "archived";

export type Prototype = {
  /** URL segment; the page lives at app/p/<slug>/page.tsx and is served at /p/<slug>. */
  slug: string;
  title: string;
  description: string;
  /** ISO date (YYYY-MM-DD) the prototype was created or last meaningfully updated. */
  date: string;
  status: PrototypeStatus;
};

export const prototypes: Prototype[] = [
  {
    slug: "pet-rock",
    title: "Pet rock room",
    description:
      "A playable pet rock terrarium: scratch, water, feed, and sing him to sleep; hold the moss to lead him with your finger; he grows, learns tricks, waves after you've been away, hatches baby siblings, and plays dress-up. No fail states, only hibernation.",
    date: "2026-11-25",
    status: "draft",
  },
  {
    slug: "example",
    title: "Weekly coaching check-in",
    description:
      "A client's weekly check-in form: energy, sleep, bodyweight, and notes for their coach, with a confirmation state after submitting.",
    date: "2026-11-20",
    status: "draft",
  },
];

export function getPrototypes() {
  return [...prototypes].sort((a, b) => b.date.localeCompare(a.date));
}
