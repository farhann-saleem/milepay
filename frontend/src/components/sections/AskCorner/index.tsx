"use client";

// The round "Ask MilePay" button fixed in the bottom-right corner, and the Ask palette it opens.
// Markup generated from cal.com's homepage, then made interactive by hand.
import { Tooltip } from "@base-ui/react/tooltip";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useOnScreen, useStill } from "@/lib/motion";
import { useOverFooter } from "../Nav/useOverFooter";
import { AskPalette, type AskRequest, type PaletteStart } from "./AskPalette";
import { XIcon } from "./icons";
import { GlobePoster, ParticleOrb, type OrbShape } from "./ParticleOrb";

declare global {
  interface Window {
    /** Set by the `askEarly` head script when ⌘K or the corner was used before React loaded. */
    __askEarly?: boolean;
    /** Tells the `askEarly` head script that React now handles ⌘K and clicks. */
    __askReady?: boolean;
  }
}

const CORNER_ORB: OrbShape = { size: 32, particleCount: 120, dotScale: 1.25, minOpacity: 0.3, brightnessScale: 1.2 };

/** The orb in the button: a still poster at first, a live spinning orb while on screen (unless reduced motion). */
function AgentGlobe({ shape, className }: { shape: OrbShape; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const still = useStill();
  const live = onScreen && !still;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("text-hp-ink", className)}
      data-orb={live ? "live" : "still"}
      style={{ width: shape.size, height: shape.size }}
    >
      {live ? <ParticleOrb {...shape} decorative /> : <GlobePoster shape={shape} />}
    </div>
  );
}

const prefetch = () => window.dispatchEvent(new Event("prefetch-command-palette"));

/**
 * Mounts the palette on first use, like cal.com's lazy-loaded dialog: on ⌘K / Ctrl+K, an
 * `open-command-palette` event (optionally carrying a question), or a hover/focus on the
 * corner button (`prefetch-command-palette`, mounted closed). Also picks up a shortcut or
 * click that happened before hydration (`window.__askEarly`).
 */
function AskPaletteLoader() {
  const [start, setStart] = useState<PaletteStart | null>(null);
  const [request, setRequest] = useState<AskRequest | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setStart("open");
      }
    };
    const onOpen = (event?: Event) => {
      const detail = event instanceof CustomEvent ? event.detail : undefined;
      const question = detail?.question;
      if (typeof question === "string" && question.trim()) {
        setRequest({ question, source: detail?.source === "sales" ? "sales" : undefined });
      }
      setStart("open");
    };
    const onPrefetch = () => setStart((value) => value ?? "prefetch");
    document.addEventListener("keydown", onKey);
    if (window.__askEarly) onOpen();
    window.__askReady = true;
    window.addEventListener("open-command-palette", onOpen);
    window.addEventListener("prefetch-command-palette", onPrefetch);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpen);
      window.removeEventListener("prefetch-command-palette", onPrefetch);
    };
  }, []);

  return start ? <AskPalette askRequest={request} start={start} /> : null;
}

export function AskCorner() {
  const ref = useRef<HTMLDivElement>(null);
  const overFooter = useOverFooter(ref);
  const [open, setOpen] = useState(false);

  // Mirror the palette's open state (it announces it with an `ask-palette` event).
  useEffect(() => {
    const onPalette = (event: Event) => setOpen(Boolean((event as CustomEvent<{ open: boolean }>).detail?.open));
    window.addEventListener("ask-palette", onPalette);
    return () => window.removeEventListener("ask-palette", onPalette);
  }, []);

  // `data-live` marks the corner as hydrated.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.live = "";
    return () => {
      delete el.dataset.live;
    };
  }, []);

  return (
    <>
      <div
        ref={ref}
        className={cn(
          "fixed right-6 bottom-6 z-[55] max-sm:right-4 max-sm:bottom-[calc(16px+env(safe-area-max-inset-bottom,0px))] print:hidden",
          overFooter && "dark",
        )}
        data-ask-corner={open ? "open" : "closed"}
      >
        <Tooltip.Provider>
          <Tooltip.Root>
            <Tooltip.Trigger
              data-slot="tooltip-trigger"
              render={
                <button
                  aria-expanded={open}
                  aria-haspopup="dialog"
                  aria-label={open ? "Close Ask MilePay" : "Ask MilePay"}
                  className="relative flex size-14 items-center justify-center rounded-full bg-hp-ink text-hp-on-ink shadow-hp-float outline-none transition-colors duration-100 ease-out hover:bg-[color-mix(in_srgb,var(--color-hp-ink)_88%,var(--color-hp-on-ink))] focus-visible:outline-2 focus-visible:outline-[var(--color-hp-ink)] focus-visible:outline-offset-2 motion-reduce:transition-none max-sm:size-13"
                  onClick={() => window.dispatchEvent(new Event(open ? "close-command-palette" : "open-command-palette"))}
                  onFocus={prefetch}
                  onPointerEnter={prefetch}
                  type="button"
                />
              }
            >
              {/* Orb and × cross-fade (150ms, with a slight scale) as the palette opens/closes. */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 flex items-center justify-center transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
                  open && "scale-90 opacity-0",
                )}
              >
                <AgentGlobe className="pointer-events-none text-hp-on-ink" shape={CORNER_ORB} />
              </span>
              <XIcon
                className={cn(
                  "absolute size-5 transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none",
                  !open && "scale-90 opacity-0",
                )}
              />
            </Tooltip.Trigger>
            {open ? null : (
              <Tooltip.Portal>
                <Tooltip.Positioner
                  className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] data-instant:transition-none"
                  data-slot="tooltip-positioner"
                  side="left"
                  sideOffset={10}
                >
                  <Tooltip.Popup
                    className="relative flex h-(--popup-height,auto) w-(--popup-width,auto) origin-(--transform-origin) text-balance rounded-md border bg-popover not-dark:bg-clip-padding text-popover-foreground text-xs shadow-md/5 transition-[width,height,scale,opacity] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-md)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:scale-98 data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0 data-instant:duration-0 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]"
                    data-slot="tooltip-popup"
                  >
                    <Tooltip.Viewport
                      className="relative size-full overflow-clip px-(--viewport-inline-padding) py-1 [--viewport-inline-padding:--spacing(2)] data-instant:transition-none **:data-current:data-ending-style:opacity-0 **:data-current:data-starting-style:opacity-0 **:data-previous:data-ending-style:opacity-0 **:data-previous:data-starting-style:opacity-0 **:data-current:w-[calc(var(--popup-width)-2*var(--viewport-inline-padding)-2px)] **:data-previous:w-[calc(var(--popup-width)-2*var(--viewport-inline-padding)-2px)] **:data-previous:truncate **:data-current:opacity-100 **:data-previous:opacity-100 **:data-current:transition-opacity **:data-previous:transition-opacity"
                      data-slot="tooltip-viewport"
                    >
                      {/* Shortcut hint for the visitor's OS (set on <html> by a head script). */}
                      <span className="hidden [[data-os='mac']_&]:inline">⌘K</span>
                      <span className="[[data-os='mac']_&]:hidden">Ctrl+K</span>
                    </Tooltip.Viewport>
                  </Tooltip.Popup>
                </Tooltip.Positioner>
              </Tooltip.Portal>
            )}
          </Tooltip.Root>
        </Tooltip.Provider>
      </div>
      <AskPaletteLoader />
    </>
  );
}
