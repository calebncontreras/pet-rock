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
        description="Pebble lives in a little terrarium. Tap him for scratches, hold open moss to lead him with your finger (a small slip before the hold finishes cancels it), tap the water dish, double-tap a snack on the table, and tap the dog bed to sing him to sleep. He grows, learns tricks, and makes you gifts while you're away."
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
