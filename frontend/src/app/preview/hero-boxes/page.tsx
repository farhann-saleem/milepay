// Dev only: the hero headline once per milestone box version, so they can be compared at a
// glance. The homepage shows HERO_BOX (Hero/boxes/index.ts); `/?box=1..5` previews one there.
import { Compare } from "./Compare";

// Dev tool: render on request, like /preview/[section].
export const instant = false;

export default function HeroBoxesPreview() {
  return (
    <main className="pt-12">
      <div className="hp relative overflow-x-clip bg-hp-page font-sans text-hp-ink antialiased">
        <Compare />
      </div>
    </main>
  );
}
