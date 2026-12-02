"use client";

import { HeroHeadline } from "@/components/sections/Hero";
import { BOXES, HERO_BOX, type BoxId } from "@/components/sections/Hero/boxes";

const VERSIONS: BoxId[] = [1, 2, 3, 4, 5];

/** The full hero headline once per milestone box version, each running its own loop. */
export function Compare() {
  return (
    <div className="page-measure grid gap-20 py-16 text-center max-tablet:gap-14">
      {VERSIONS.map((id) => (
        <section key={id} aria-label={`Version ${id}`} className="grid gap-6">
          <p className="m-0 font-sans text-sm leading-normal font-medium text-hp-muted">
            <span className="font-semibold text-hp-ink">Version {id}</span>
            <span className="mx-2" aria-hidden="true">|</span>
            {BOXES[id].name}
            {id === HERO_BOX && <span className="font-semibold text-hp-accent"> (homepage default)</span>}
          </p>
          <HeroHeadline as="h2" box={id} />
        </section>
      ))}
      <section aria-label="Original chip" className="grid gap-6">
        <p className="m-0 font-sans text-sm leading-normal font-medium text-hp-muted">
          <span className="font-semibold text-hp-ink">Original</span>
          <span aria-hidden="true" className="mx-2">|</span>
          The chip on the homepage before these versions, for reference
        </p>
        <HeroHeadline as="h2" box={0} />
      </section>
    </div>
  );
}
