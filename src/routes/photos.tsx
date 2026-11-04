import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PHOTOS } from "@/lib/club-data";
import { pageMeta } from "@/lib/seo";
import { PageHeader, Reveal, Section } from "@/components/club/Bits";
import { Lightbox, PolaroidPhoto } from "@/components/club/Lightbox";

export const Route = createFileRoute("/photos")({
  head: () => pageMeta("Photo wall", "Moments from our club: drawing and crafting, mentors teaching, show-off day and computer lab day."),
  component: Photos,
});

const TILTS = ["-3deg", "2deg", "-1.5deg", "3deg"];

function Photos() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <PageHeader eyebrow="📸 Photos" emoji="🖼️" title="Moments from our club" intro="Paper, crayons, whiteboards and screens — tap any photo to see it big. Use ← → to flip through." />
      <Section>
        <div className="mx-auto grid max-w-6xl gap-12 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {PHOTOS.map((p, i) => (
            <Reveal key={p.src} delay={i * 100}>
              <PolaroidPhoto photo={p} tilt={TILTS[i % TILTS.length] ?? "0deg"} onOpen={() => setOpen(i)} eager={i === 0} />
            </Reveal>
          ))}
        </div>
      </Section>
      <Lightbox items={PHOTOS} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
    </>
  );
}
