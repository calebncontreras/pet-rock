# Prime Fitness · UI Prototypes

A private sandbox for **clickable UI prototypes** for Prime Fitness, an online strength coaching business for adults, especially those 50 and over.

This repo is for exploring and testing ideas with coaches and clients. **It is never production.** Nothing here talks to a backend, stores data, or handles real customer information. Every screen uses illustrative data.

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4 with Prime Fitness brand tokens (`app/globals.css`)
- ESLint (`eslint-config-next`)
- Fonts via `next/font/google`: Source Serif 4 for headings, Inter for body

## Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open [http://localhost:4317](http://localhost:4317). The home page lists every registered prototype.

Other scripts:

```bash
npm run build   # production build (used as a type/compile check)
npm run lint    # ESLint
```

## Add a prototype

1. **Create the page** at `app/p/<slug>/page.tsx`. Use a short, kebab-case slug (for example `onboarding-intake`). It will be served at `/p/<slug>`.
2. **Register it** in `prototypes/registry.ts` with `slug`, `title`, `description`, `date` (`YYYY-MM-DD`), and `status` (`draft`, `in-review`, `approved`, or `archived`). The home page reads this file to build its card grid.
3. **Keep it self-contained.** Put any prototype-specific components, mock data, and helpers inside `app/p/<slug>/`. Don't import from another prototype's folder. If something is genuinely reusable, promote it into `components/ui`.
4. **Use illustrative data only.** Invent names and numbers. Never paste in real client details, health information, emails, or credentials.
5. **Build on the shared pieces.** Reuse `components/ui` and the brand tokens rather than restyling from scratch.
6. Open it as a **draft pull request** for review.

`app/p/example` is a working reference: a weekly coaching check-in form with validation and a confirmation state.

## Design system

### Brand tokens

Defined once in `app/globals.css` as CSS variables (`--pf-*`) and mapped into the Tailwind theme.

| Token | Value | Tailwind |
| --- | --- | --- |
| Action (teal) | `#0F766E` | `bg-primary`, `text-primary` |
| Action hover | `#115E59` | `hover:bg-primary-hover` |
| Action tint | `#F0FDFA` | `bg-primary-soft` |
| Text | slate-900 | `text-ink` |
| Muted text | slate-600 / slate-500 | `text-ink-muted`, `text-ink-subtle` |
| Borders | slate-200 / slate-300 | `border-line`, `border-line-strong` |
| Background | white, slate-50 surface | `bg-background`, `bg-surface` |
| Fonts | Source Serif 4 / Inter | `font-heading`, `font-sans` |
| Tap target | 48px minimum | `min-h-tap` |

Light mode only. Body text is 17px; keep text at 16px or larger and controls at least 48px tall.

### Components (`components/ui`)

- `Button` / `ButtonLink`: `variant="primary"` (solid teal) or `"secondary"` (teal outline); `size="md"` or `"lg"`
- `Card`, `CardTitle`, `CardDescription`
- `Input`, `Textarea`: labelled fields with optional `hint` and `error`
- `Badge`: `tone="neutral" | "primary" | "success" | "warning"`
- `PageHeader`: eyebrow, title, description, and optional actions
- `Container`: centered max-width page wrapper
- `SiteHeader`, `SiteFooter`: "Prime Fitness" chrome, rendered by the root layout
- `cn`: tiny class-name joiner
