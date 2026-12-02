"use client";

import { cn } from "@/lib/cn";
import { useArrived, useOnScreen, useStill } from "@/lib/motion";
import { lightInvert, type Place, places, sideCaption } from "./data";
import { type HubLayout, hubLayouts } from "./layout";
import { useTouchLines } from "./useTouchLines";

const at = (value: number, of: number) => `${(value / of) * 100}%`;

/** Light (or unlight) the line that belongs to the hovered tile. */
function lightLine(tile: HTMLElement, slug: string, on: boolean) {
  tile.closest("figure")?.querySelector(`[data-line="${slug}"]`)?.classList.toggle("lit", on);
}

/**
 * Logo tiles around the MilePay tile, joined by curves. When the hub arrives (`data-in` on the
 * `group/hub` container) the lines fade in 60ms apart, then the tiles rise in 70ms apart after
 * 300ms, and the MilePay tile scales up. Hovering a tile darkens its line.
 */
function HubFigure({
  layout,
  tile,
  hub,
  seen,
  label,
  className,
}: {
  layout: HubLayout;
  tile: string;
  hub: string;
  seen: boolean;
  label: string;
  className?: string;
}) {
  return (
    <figure
      aria-label={label}
      className={cn("relative mx-auto my-0 w-full max-w-[1000px]", className)}
      style={{ aspectRatio: `${layout.width} / ${layout.height}` }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 size-full overflow-visible"
        fill="none"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
      >
        {layout.nodes.map((node) => (
          <path
            className="stroke-hp-muted/35 opacity-0 transition-[opacity,stroke] duration-700 ease-out group-data-in/hub:opacity-100 motion-reduce:opacity-100 motion-reduce:transition-none [&.lit]:stroke-hp-text"
            d={layout.path(node)}
            data-line={node.slug}
            key={node.slug}
            strokeWidth={1.5}
            style={{ transitionDelay: `${60 * node.order}ms` }}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {layout.captions.map((caption) => (
        <figcaption
          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[13px] text-hp-subtle"
          key={caption.side}
          style={{ left: at(caption.x, layout.width), top: at(caption.y, layout.height) }}
        >
          {sideCaption[caption.side]}
        </figcaption>
      ))}
      {layout.nodes.map((node) => {
        const place = places[node.slug];
        const { name, file } = place;
        return (
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2"
            key={node.slug}
            style={{ left: at(node.x, layout.width), top: at(node.y, layout.height) }}
          >
            <span
              className={cn(
                tile,
                "relative grid translate-y-2 place-items-center rounded-[14px] bg-hp-surface opacity-0 shadow-hp-raised transition-[opacity,translate] duration-500 ease-out group-data-in/hub:translate-y-0 group-data-in/hub:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none",
              )}
              onPointerEnter={(e) => lightLine(e.currentTarget, node.slug, true)}
              onPointerLeave={(e) => lightLine(e.currentTarget, node.slug, false)}
              style={{ transitionDelay: seen ? `${300 + 70 * node.order}ms` : undefined }}
              title={name}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={name}
                className={cn("size-[58%] object-contain", lightInvert(place))}
                data-nimg="1"
                decoding="async"
                height={32}
                loading="lazy"
                src={`/milepay/logos/${file}`}
                style={{ color: "transparent" }}
                width={32}
              />
            </span>
          </span>
        );
      })}
      <span
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: at(layout.hub.x, layout.width), top: at(layout.hub.y, layout.height) }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="MilePay"
          className={cn(
            hub,
            "block scale-95 opacity-0 shadow-hp-lift transition-[opacity,scale] duration-500 ease-out group-data-in/hub:scale-100 group-data-in/hub:opacity-100 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none dark:shadow-[0_0_0_1px_var(--color-hp-hairline)]",
          )}
          data-nimg="1"
          decoding="async"
          height={96}
          loading="lazy"
          src="/milepay/tile.svg"
          style={{ color: "transparent" }}
          width={96}
        />
      </span>
    </figure>
  );
}

/**
 * The hub of logos. Reveals itself once 30% in view; on touch screens the lines light
 * one after another while it stays on screen (see `useTouchLines`).
 */
export function Integrations({ className }: { className?: string }) {
  const [ref, arrived] = useArrived<HTMLDivElement>();
  const onScreen = useOnScreen(ref);
  const reduced = useStill();
  useTouchLines(ref, arrived, onScreen, reduced);
  return (
    <div
      className={cn(
        "group/hub @container rounded-[28px] bg-hp-tint/[0.045] p-10 shadow-hp-plate max-tablet:rounded-[20px] max-tablet:px-4 max-tablet:py-6",
        className,
      )}
      data-hub=""
      data-in={arrived || undefined}
      ref={ref}
    >
      {hubLayouts.map(({ layout, className: figureClass, tile, hub }) => (
        <HubFigure
          className={figureClass}
          hub={hub}
          key={layout.width}
          label="MilePay in the middle of the places clients and freelancers already meet"
          layout={layout}
          seen={arrived}
          tile={tile}
        />
      ))}
    </div>
  );
}
