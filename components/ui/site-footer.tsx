import { Container } from "./container";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <Container className="flex flex-col gap-2 py-8 text-base text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="font-heading text-lg font-semibold text-ink">
          Prime Fitness
        </p>
        <p>Clickable prototypes only. All data shown is illustrative.</p>
      </Container>
    </footer>
  );
}
