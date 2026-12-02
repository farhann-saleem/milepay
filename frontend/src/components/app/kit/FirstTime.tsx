"use client";

// unfair.so's first-time state, for a user with nothing on a page yet:
// 1. a hero card: a grey panel with a small, realistic MilePay preview and a few faces around
//    it, then a display title, one lead line, three numbered steps and the buttons;
// 2. three "how it works" rows (a mini preview on a grey panel, a title, one line), the
//    preview alternating sides;
// 3. optionally a dark card with one action (never an upgrade or a paywall).
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Avatar } from "../Avatar";
import { U_BTN_BLUE, U_BTN_ON_DARK, U_BTN_WHITE, U_CARD, U_CARD_TITLE, U_HERO_TITLE, U_PLATE, U_REVEAL } from "./tokens";

export interface FtAction {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: ReactNode;
}

function ActionButton({ action, className }: { action: FtAction; className: string }) {
  return action.href ? (
    <Link className={className} href={action.href}>
      {action.icon}
      {action.label}
    </Link>
  ) : (
    <button className={className} onClick={action.onClick} type="button">
      {action.icon}
      {action.label}
    </button>
  );
}

const delay = (ms: number): CSSProperties => ({ ["--tw-animation-delay" as string]: `${ms}ms` }) as CSSProperties;

/** Faces floating around the hero preview (decorative). Positions follow unfair's. */
const FACE_SPOTS: { left: string; top: string; size: number; hideSm?: boolean }[] = [
  { left: "24%", top: "3%", size: 34 },
  { left: "4%", top: "46%", size: 34, hideSm: true },
  { left: "83%", top: "26%", size: 34 },
  { left: "29%", top: "82%", size: 30, hideSm: true },
  { left: "66%", top: "90%", size: 32 },
];

export function Faces({ faces }: { faces: { name: string; src: string }[] }) {
  return (
    <>
      {faces.slice(0, FACE_SPOTS.length).map((f, i) => {
        const spot = FACE_SPOTS[i]!;
        return (
          <span
            className={cn("absolute", U_REVEAL, spot.hideSm && "max-tablet:hidden")}
            key={f.src}
            style={{ left: spot.left, top: spot.top, ...delay(180 + i * 70) }}
          >
            <Avatar className="ring-2 ring-(--u-card)" name={f.name} size={spot.size} src={f.src} />
          </span>
        );
      })}
    </>
  );
}

/** The numbered steps: 20px blue circles (13px / 600, blue on #ebefff), 14px text, 8px apart. */
export function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="m-0 grid list-none gap-2 p-0">
      {steps.map((s, i) => (
        <li className="flex items-start gap-2.5 text-[14px] leading-5 text-(--u-ink)" key={s}>
          <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-(--u-blue-soft) text-[13px] leading-none font-semibold text-(--u-blue-ink) tabular-nums">
            {i + 1}
          </span>
          <span>
            <span className="sr-only">Step {i + 1}: </span>
            {s}
          </span>
        </li>
      ))}
    </ol>
  );
}

export interface HeroProps {
  /** The mini UI shown in the grey panel. */
  preview: ReactNode;
  faces?: { name: string; src: string }[];
  title: string;
  /** One lead line, 2 lines max at 440px. */
  lead: string;
  steps: [string, string, string];
  primary: FtAction;
  secondary?: FtAction;
  /** stack: preview on top (Campaigns, Inbox, Payments). split: text left, preview right (Orders). */
  layout?: "stack" | "split";
}

export function Hero({ preview, faces = [], title, lead, steps, primary, secondary, layout = "stack" }: HeroProps) {
  const body = (
    <div className={cn("grid content-start gap-0", layout === "stack" ? "px-8 pt-6 pb-8 max-tablet:px-5 max-tablet:pb-6" : "px-6 py-7 max-tablet:px-5 max-tablet:py-6")}>
      <h2 className={U_HERO_TITLE}>{title}</h2>
      <p className="m-0 mt-3 max-w-[440px] text-[15px] leading-[22px] text-(--u-muted)">{lead}</p>
      <div className="mt-5">
        <Steps steps={steps} />
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <ActionButton action={primary} className={U_BTN_BLUE} />
        {secondary ? <ActionButton action={secondary} className={U_BTN_WHITE} /> : null}
      </div>
    </div>
  );
  if (layout === "split")
    return (
      <section aria-label={title} className={cn(U_CARD, U_REVEAL, "grid grid-cols-[minmax(0,1fr)_minmax(0,400px)] items-stretch gap-2 p-2 max-desktop:grid-cols-1")}>
        {body}
        <div aria-hidden="true" className={cn(U_PLATE, "relative grid min-h-[220px] place-items-center overflow-hidden rounded-[12px] p-6 max-desktop:order-first")}>
          {preview}
        </div>
      </section>
    );
  return (
    <section aria-label={title} className={cn(U_CARD, U_REVEAL, "overflow-hidden")}>
      <div aria-hidden="true" className={cn(U_PLATE, "relative grid h-[252px] place-items-center overflow-hidden px-4 max-tablet:h-[232px]")}>
        <Faces faces={faces} />
        <div className={cn("relative w-full max-w-[380px]", U_REVEAL)} style={delay(80)}>
          {preview}
        </div>
      </div>
      {body}
    </section>
  );
}

export interface HowRow {
  preview: ReactNode;
  title: string;
  sub: string;
}

/** The three "how it works" cards, preview alternating left and right. */
export function HowItWorks({ rows }: { rows: HowRow[] }) {
  return (
    <ul aria-label="How it works" className="m-0 grid list-none gap-3 p-0">
      {rows.map((r, i) => {
        const right = i % 2 === 1;
        return (
          <li
            className={cn(U_CARD, U_REVEAL, "grid grid-cols-[300px_minmax(0,1fr)] items-center gap-6 p-3.5 max-tablet:grid-cols-1 max-tablet:gap-4", right && "tablet:grid-cols-[minmax(0,1fr)_300px]")}
            key={r.title}
            style={delay(120 + i * 80)}
          >
            <div aria-hidden="true" className={cn(U_PLATE, "grid h-[158px] place-items-center overflow-hidden rounded-[12px] px-5", right && "tablet:order-2")}>
              <div className="w-full max-w-[236px]">{r.preview}</div>
            </div>
            <div className={cn("grid gap-1.5 pr-4 max-tablet:px-2 max-tablet:pb-2", right && "pl-3.5 max-tablet:pl-2")}>
              <h3 className={U_CARD_TITLE}>{r.title}</h3>
              <p className="m-0 text-[13px] leading-[18px] text-(--u-muted)">{r.sub}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The dark closing card: one title, one line, a white button. */
export function DarkCard({ title, sub, action }: { title: string; sub: string; action: FtAction }) {
  return (
    <section aria-label={title} className={cn(U_REVEAL, "flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-[16px] bg-(--u-dark) px-8 py-9 max-tablet:px-5 max-tablet:py-6")} style={delay(380)}>
      <div className="grid min-w-0 gap-1">
        <h2 className="m-0 text-[18px] leading-6 font-semibold tracking-[-0.01em] text-(--u-dark-ink)">{title}</h2>
        <p className="m-0 text-[14px] leading-5 text-(--u-dark-muted)">{sub}</p>
      </div>
      <ActionButton action={action} className={U_BTN_ON_DARK} />
    </section>
  );
}

/** Hero + how it works + dark card, in one column. */
export function FirstTime({ hero, how, dark }: { hero: HeroProps; how?: HowRow[]; dark?: { title: string; sub: string; action: FtAction } }) {
  return (
    <div className="grid gap-4">
      <Hero {...hero} />
      {how?.length ? (
        <div className="mt-5">
          <HowItWorks rows={how} />
        </div>
      ) : null}
      {dark ? <DarkCard {...dark} /> : null}
    </div>
  );
}
