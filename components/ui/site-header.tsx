import Link from "next/link";
import { Container } from "./container";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <Container className="flex min-h-20 items-center justify-between gap-4">
        <Link
          href="/"
          className="flex min-h-tap items-center gap-3 rounded-brand"
        >
          <span
            aria-hidden
            className="flex size-10 items-center justify-center rounded-brand bg-primary font-heading text-xl font-bold text-primary-foreground"
          >
            P
          </span>
          <span className="whitespace-nowrap font-heading text-2xl font-semibold text-ink">
            Prime Fitness
          </span>
        </Link>
        <span className="hidden rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-ink-muted sm:inline-flex">
          Prototype sandbox
        </span>
      </Container>
    </header>
  );
}
