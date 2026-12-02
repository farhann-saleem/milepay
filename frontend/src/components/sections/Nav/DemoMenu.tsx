"use client";

// "Try the demo" in the nav bar, in place of cal.com's "Talk to sales": a link with two
// rotating face photos of the demo cast that opens a hover card offering the Client and
// Freelancer demo accounts. Same avatars, card, timing and motion as cal.com's sales card.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { avatarSrc, demoAccounts, demoLinks } from "./data";
import { NAV_ITEM_HOVER } from "./parts";

/** The demo cast, in the order the two nav avatars step through them (two at a time). */
const AVATARS = [
  "sara-northwind",
  "hamza-editside",
  "james-lumen",
  "zara-karachi-threads",
  "ayesha-khan",
  "bilal-ahmed",
].map(avatarSrc);

const CLOSE_DELAY_MS = 150;

type Slot = { current: number; previous: number | null };

/**
 * cal.com's two overlapping avatars, unchanged: 24px circles, the second 8px under the first
 * and cut into a crescent by a radial mask (a 2px gap ring around the first face, so it reads
 * against any nav background). Each time the card opens they advance by two faces: the first
 * one cross-fades (200ms) immediately, the second 150ms later.
 */
function Avatars({ turn }: { turn: boolean }) {
  const [slots, setSlots] = useState<[Slot, Slot]>([
    { current: 0, previous: null },
    { current: 1, previous: null },
  ]);
  useEffect(() => {
    if (!turn) return;
    const advance = (slot: Slot): Slot => ({ current: (slot.current + 2) % AVATARS.length, previous: slot.current });
    setSlots(([first, second]) => [advance(first), second]);
    const timer = setTimeout(() => setSlots(([first, second]) => [first, advance(second)]), 150);
    return () => clearTimeout(timer);
  }, [turn]);

  const avatar = (src: string, className: string, key: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- cal.com's markup (24px avatar, eager)
    <img
      key={key}
      alt=""
      className={className}
      data-nimg="1"
      decoding="async"
      height="24"
      loading="eager"
      src={src}
      style={{ color: "transparent" }}
      width="24"
    />
  );

  return (
    <span className="-space-x-2 flex">
      {/* Every face, loaded up front so the swaps never flash. */}
      <span aria-hidden="true" className="sr-only">
        {AVATARS.map((src) => avatar(src, "", `preload-${src}`))}
      </span>
      {slots.map((slot, i) => (
        <span
          key={i === 0 ? "first" : "second"}
          className={cn(
            "relative size-6 overflow-hidden rounded-full",
            i === 0 ? "z-10" : "[mask-image:radial-gradient(circle_at_-4px_50%,transparent_14px,black_14.5px)]",
          )}
        >
          {slot.previous !== null &&
            avatar(
              AVATARS[slot.previous] ?? "",
              "fade-out fill-mode-forwards absolute inset-0 size-full animate-out object-cover duration-200",
              `out-${slot.previous}`,
            )}
          {avatar(
            AVATARS[slot.current] ?? "",
            cn("absolute inset-0 size-full object-cover", slot.previous !== null && "fade-in animate-in duration-200"),
            `in-${slot.current}`,
          )}
        </span>
      ))}
    </span>
  );
}

const OPTION =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left no-underline outline-none transition-[background-color,color] duration-100 ease-out focus-visible:ring-2 motion-reduce:transition-none";
const OPTION_TONE =
  "bg-hp-tint/[0.05] text-hp-ink hover:bg-hp-tint/[0.1] focus-visible:ring-ring active:bg-hp-tint/[0.14]";

export function DemoMenu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Open right away on hover or focus.
  const show = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  // Close 150ms after the pointer or focus leaves.
  const hide = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };

  // Escape closes the card.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  return (
    <div
      className={cn("relative", className)}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) hide();
      }}
      onFocus={show}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <a
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Try the demo"
        className={cn(NAV_ITEM_HOVER, "gap-2 px-2.5")}
        data-tracking-id="nav-link-demo"
        href={demoLinks.signIn}
        title="Try the demo"
      >
        <Avatars turn={open} />
        <span data-nav-sales-label="true">Try the demo</span>
      </a>
      <div
        aria-hidden={!open}
        aria-label="Demo accounts"
        className={cn(
          "absolute top-full right-0 z-50 mt-2.5 origin-top-right overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-black/10 shadow-xl transition-[opacity,transform,visibility] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
        inert={!open}
        role="dialog"
        style={{ width: 288 }}
      >
        {/* Hover bridge over the gap between the link and the card. */}
        <div aria-hidden="true" className="-top-2.5 absolute inset-x-0 h-2.5" />
        <div className="p-4">
          <p className="m-0 font-display text-lg text-foreground">Which side first?</p>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            {demoAccounts.map((account) => (
              <li key={account.key}>
                <a className={cn(OPTION, OPTION_TONE)} data-demo-account={account.key} href={account.href}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- small static avatar */}
                  <img
                    alt=""
                    aria-hidden="true"
                    className="size-8 shrink-0 rounded-full object-cover"
                    decoding="async"
                    height="32"
                    loading="lazy"
                    src={account.avatar}
                    width="32"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm leading-5">
                      <span className="font-medium">{account.role}</span>
                      <span className="text-muted-foreground"> · {account.name}</span>
                    </span>
                    <span className="block truncate text-xs leading-4 text-muted-foreground">{account.hint}</span>
                  </span>
                </a>
              </li>
            ))}
            <li>
              <a
                className={cn(
                  "flex h-10 w-full items-center justify-center rounded-lg text-sm no-underline outline-none transition-[background-color,color] duration-100 ease-out focus-visible:ring-2 motion-reduce:transition-none",
                  OPTION_TONE,
                )}
                href={demoLinks.getStarted}
              >
                Create your own account
              </a>
            </li>
          </ul>
          <p className="m-0 mt-4 text-xs leading-relaxed text-muted-foreground">
            Demo data. No money moves and nothing is charged.
          </p>
        </div>
      </div>
    </div>
  );
}
