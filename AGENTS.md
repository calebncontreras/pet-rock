# Agent guide: Prime Fitness UI prototypes

This repo holds **clickable UI prototypes only**. It is never production. Read `README.md` for the full workflow.

## Rules

- **One folder per prototype.** Build each prototype under `app/p/<slug>/` (kebab-case slug) and register it in `prototypes/registry.ts` so it appears on the home page. Keep it self-contained: its components, mock data, and helpers live in that folder. Never import from another prototype's folder.
- **Reuse the design system.** Use `components/ui` (Button, ButtonLink, Card, Input, Textarea, Badge, PageHeader, Container) and the brand tokens in `app/globals.css` (`bg-primary`, `text-ink`, `border-line`, `font-heading`, `min-h-tap`, and so on). Don't hardcode hex colors or add a second component library. Promote something into `components/ui` only if it is genuinely reusable, and keep it generic.
- **Brand and accessibility.** Light mode only. One action color (teal `#0F766E`). Audience is adults, many 50+: body text 16px or larger, tap targets at least 48px, generous spacing, plain language, visible focus states.
- **No real customer data.** Invent names, numbers, and notes. Never use real client details, health information, emails, or phone numbers.
- **No secrets.** No API keys, tokens, `.env` files, or calls to real backends. Simulate network activity locally.
- **Draft PRs.** Open each new prototype on its own branch as a **draft pull request**.
- **Before you finish,** run `npm run lint` and `npm run build`; both must pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
