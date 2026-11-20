import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import {
  getPrototypes,
  type PrototypeStatus,
} from "@/prototypes/registry";

const statusLabel: Record<PrototypeStatus, string> = {
  draft: "Draft",
  "in-review": "In review",
  approved: "Approved",
  archived: "Archived",
};

const statusTone = {
  draft: "warning",
  "in-review": "primary",
  approved: "success",
  archived: "neutral",
} as const;

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function Home() {
  const items = getPrototypes();

  return (
    <Container className="py-12 sm:py-16">
      <PageHeader
        eyebrow="Prime Fitness · UI prototypes"
        title="Prototype library"
        description="Clickable concepts for our coaching experience, built to test ideas with coaches and clients before anything goes to production. Every screen uses illustrative data."
      />

      {items.length === 0 ? (
        <Card className="mt-10 text-center">
          <h2 className="text-2xl font-semibold">No prototypes yet</h2>
          <p className="mt-2 text-ink-muted">
            Add a page under <code>app/p/&lt;slug&gt;</code> and register it in{" "}
            <code>prototypes/registry.ts</code> to see it here.
          </p>
        </Card>
      ) : (
        <ul className="mt-10 grid gap-6 sm:grid-cols-2">
          {items.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/p/${p.slug}`}
                className="group block h-full rounded-brand"
              >
                <Card className="flex h-full flex-col transition-shadow group-hover:border-primary/40 group-hover:shadow-md">
                  <div className="flex items-center justify-between gap-3">
                    <Badge tone={statusTone[p.status]}>
                      {statusLabel[p.status]}
                    </Badge>
                    <time dateTime={p.date} className="text-base text-ink-subtle">
                      {formatDate(p.date)}
                    </time>
                  </div>
                  <h2 className="mt-5 text-2xl font-semibold group-hover:text-primary">
                    {p.title}
                  </h2>
                  <p className="mt-2 flex-1 text-ink-muted">{p.description}</p>
                  <p className="mt-6 font-semibold text-primary">
                    Open prototype <span aria-hidden>→</span>
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
