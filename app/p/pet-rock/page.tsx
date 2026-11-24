import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { PetRockGame } from "./pet-rock-game";

export const metadata: Metadata = {
  title: "Pet rock room",
};

export default function PetRockPage() {
  return (
    <Container className="py-12 sm:py-16">
      <PageHeader
        eyebrow="Pet rock game · first playable slice"
        title="Pet rock room"
        description="Pebble is a brand-new rock with a baby brain. Keep it fed, watered, and scratched when it pings you, and teach it its first skill."
        actions={
          <ButtonLink href="/" variant="secondary">
            All prototypes
          </ButtonLink>
        }
      />
      <div className="mt-10">
        <PetRockGame />
      </div>
    </Container>
  );
}
