import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { CheckInForm } from "./check-in-form";

export const metadata: Metadata = {
  title: "Weekly coaching check-in",
};

// Illustrative data only. Not a real client.
const client = {
  firstName: "Margaret",
  coach: "Coach Dana",
  week: 6,
  program: "Strong at 60 · Foundations",
  lastBodyweightLb: 152.4,
};

export default function ExamplePrototypePage() {
  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <PageHeader
        eyebrow={`Week ${client.week} · ${client.program}`}
        title={`Weekly check-in, ${client.firstName}`}
        description={`Takes about two minutes. ${client.coach} reads every check-in and will reply within one business day.`}
        actions={
          <ButtonLink href="/" variant="secondary">
            All prototypes
          </ButtonLink>
        }
      />
      <div className="mt-10">
        <CheckInForm client={client} />
      </div>
    </Container>
  );
}
