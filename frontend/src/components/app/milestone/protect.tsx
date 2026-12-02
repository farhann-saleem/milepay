"use client";

// The protection layer every deliverable preview shares: a tiled watermark that drops away, a
// blur that clears, a banner that collapses. All of it is driven by `locked` with CSS
// transitions, so the unlock animates live (also when another tab approves) and is instant
// under prefers-reduced-motion. Plus the inline API result line used across the page.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ApiResult } from "@/lib/milepay/types";
import { AlertIcon, CircleCheckIcon } from "../icons";

/** Film photos in /public/milepay/film used as stand-ins for submitted work. */
export const FILM = {
  agencyTeam: "/milepay/film/agency-team-laptop.webp",
  clientPhone: "/milepay/film/client-approves-phone.webp",
  contractReview: "/milepay/film/contract-review.webp",
  designerTablet: "/milepay/film/designer-tablet-window.webp",
  deskAbove: "/milepay/film/desk-above-tax.webp",
  devHands: "/milepay/film/dev-hands-laptop.webp",
  editorDesk: "/milepay/film/editor-desk-lamp.webp",
  handsPhone: "/milepay/film/hands-phone.webp",
  photographerTall: "/milepay/film/photographer-street-tall.webp",
  podcastEditor: "/milepay/film/podcast-editor.webp",
  studioDesk: "/milepay/film/studio-desk-window.webp",
  walkingTall: "/milepay/film/walking-laptop-bag-tall.webp",
  writerNotebook: "/milepay/film/writer-notebook.webp",
} as const;

/** "Staging URL and notes" → "staging URL and notes": lowercases the first letter only (keeps URL, PDF…). */
export const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** Unlock motion: long enough to read as "the protection lifts", within cal.com's 150–600ms+ range. */
const LIFT = "duration-700 ease-hp motion-reduce:transition-none";

/**
 * True for a moment after `locked` flips to false while this component is mounted (a live
 * release, here or in another tab). Use it for one-off celebratory bits; the protection itself
 * animates through CSS transitions on `locked`.
 */
export function useJustUnlocked(locked: boolean, ms = 2400): boolean {
  const prev = useRef(locked);
  const [just, setJust] = useState(false);
  useEffect(() => {
    const was = prev.current;
    prev.current = locked;
    if (!was || locked) return;
    setJust(true);
    const t = window.setTimeout(() => setJust(false), ms);
    return () => window.clearTimeout(t);
  }, [locked, ms]);
  return just;
}

/**
 * Tiled diagonal "MilePay · not approved yet" text. On unlock it drops and fades.
 * `tone="light"` for photos and video (white text), `"ink"` for paper (documents).
 */
export function Watermark({ show, tone = "light", label = "MilePay · not approved yet" }: { show: boolean; tone?: "light" | "ink"; label?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden transition-[opacity,translate] select-none",
        LIFT,
        show ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0",
      )}
      data-watermark={show ? "on" : "off"}
    >
      <div className="absolute -inset-[60%] flex rotate-[-24deg] flex-wrap content-center justify-center gap-x-12 gap-y-10">
        {Array.from({ length: 90 }, (_, i) => (
          <span
            className={cn(
              "text-[11px] leading-none font-semibold tracking-[0.14em] whitespace-nowrap uppercase",
              tone === "light" ? "text-white/70 [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]" : "text-hp-ink/[0.14]",
            )}
            key={i}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A film photo standing in for an export / creative / photo: low-res + watermark until release. */
export function ProtectedImage({
  src,
  alt,
  locked,
  caption,
  className,
  imgClassName,
}: {
  src: string;
  alt: string;
  locked: boolean;
  caption?: ReactNode;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <figure className={cn("relative m-0 min-w-0 overflow-hidden rounded-[10px] bg-hp-well", className)}>
      <img
        alt={alt}
        className={cn(
          "block size-full object-cover transition-[filter,scale]",
          LIFT,
          locked ? "scale-[1.04] blur-[3px] saturate-[0.65]" : "scale-100 blur-0 saturate-100",
          imgClassName,
        )}
        decoding="async"
        draggable={false}
        loading="lazy"
        src={src}
      />
      <Watermark show={locked} />
      {caption ? (
        <figcaption className="absolute inset-x-0 bottom-0 flex min-w-0 items-end bg-linear-to-t from-black/70 to-transparent px-2.5 pt-6 pb-2 text-[12px] leading-4 font-medium text-white">
          <span className="min-w-0 truncate">{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** Height-collapsing wrapper (grid-rows 1fr → 0fr) for the "not approved yet" banner. */
export function Collapse({ open, children, className }: { open: boolean; children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden={open ? undefined : true}
      className={cn("grid transition-[grid-template-rows,opacity]", LIFT, open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0", className)}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** Blur that clears on unlock (documents, report tables). */
export const blurUntil = (locked: boolean) => cn("transition-[filter,opacity]", LIFT, locked ? "blur-[5px] opacity-70 select-none" : "blur-0 opacity-100");

/**
 * The engine's answer, inline: "409 illegal_transition · State is FUNDED, approve needs SUBMITTED".
 * Errors are announced (role=alert); successes politely (role=status).
 */
export function ApiNotice({ result, className }: { result: ApiResult | null; className?: string }) {
  if (!result) return null;
  const ok = result.ok;
  return (
    <p
      className={cn(
        "m-0 flex min-w-0 items-start gap-2 text-[13px] leading-5 animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none",
        ok ? "text-success-foreground" : "text-destructive-foreground",
        className,
      )}
      role={ok ? "status" : "alert"}
    >
      {ok ? <CircleCheckIcon className="mt-0.5 size-4 shrink-0" /> : <AlertIcon className="mt-0.5 size-4 shrink-0" />}
      <span className="min-w-0">
        <span className="font-mono text-[12px] font-semibold tabular-nums">
          {result.status} {result.code}
        </span>
        <span aria-hidden="true"> · </span>
        <span className="text-hp-ink">{result.note}</span>
      </span>
    </p>
  );
}
