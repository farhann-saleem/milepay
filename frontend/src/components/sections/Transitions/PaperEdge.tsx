// Torn paper edge (8x.life's ripped sheets). A 72px strip holding one sheet of paper:
//   side="top"    the sheet below starts with a ripped top edge, lying over the section before it;
//   side="bottom" the sheet above ends with a ripped bottom edge, casting a soft shadow below.
// The SVG keeps its scale (slice), so phones see a cropped piece of the same tear, never a squashed one.
import { cn } from "@/lib/cn";
import { TORN_HEIGHT, TORN_WIDTH, tornEdge } from "./torn";

const SHADOW = {
  top: "[filter:drop-shadow(0_-1px_1px_rgb(0_0_0/0.35))_drop-shadow(0_-6px_10px_rgb(0_0_0/0.25))]",
  bottom:
    "[filter:drop-shadow(0_2px_2px_rgb(0_0_0/0.16))_drop-shadow(0_10px_14px_rgb(0_0_0/0.12))] dark:[filter:drop-shadow(0_2px_2px_rgb(0_0_0/0.6))_drop-shadow(0_10px_16px_rgb(0_0_0/0.5))]",
};

export function PaperEdge({
  side,
  seed = 8,
  className,
  paper = "fill-hp-page",
}: {
  side: "top" | "bottom";
  seed?: number;
  className?: string;
  /** Fill class for the sheet (defaults to the page colour). */
  paper?: string;
}) {
  const edge = tornEdge(seed);
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative h-[72px] max-tablet:h-14",
        // Clip the shadow on the side where the sheet runs on, so only the rip casts one. The sheet
        // itself runs 2px past the strip there, covering any subpixel seam with the section beside it.
        side === "top" ? "[clip-path:inset(-48px_0_-2px_0)]" : "[clip-path:inset(-2px_0_-48px_0)]",
        className,
      )}
    >
      <svg
        className={cn(
          "absolute inset-x-0 h-[calc(100%+2px)] w-full",
          side === "top" ? "top-0" : "-top-[2px]",
          SHADOW[side],
        )}
        preserveAspectRatio="xMidYMid slice"
        viewBox={`0 0 ${TORN_WIDTH} ${TORN_HEIGHT}`}
      >
        <path className={paper} d={side === "top" ? edge.below : edge.above} />
        {/* Fibres: a pale rim along the rip. */}
        <path
          className="stroke-white/90 dark:stroke-white/20"
          d={edge.line}
          fill="none"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
