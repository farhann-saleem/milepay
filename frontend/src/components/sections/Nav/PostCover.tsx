// Cover illustrations for the Security menu's featured story. They use the frame, drafting grid
// and plate shapes of cal.com's blog covers (a code card, a row of badges, a ranked list),
// drawn with MilePay content: a refused release, the four guards, the five states.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { CoverSpec } from "./data";

/** Frame shared by every cover: paper background, drafting grid and the scaled stage. */
export function PostCover({ cover }: { cover: CoverSpec }) {
  return (
    <figure
      className="cover-frame relative m-0 overflow-hidden bg-hp-page text-hp-quiet size-full"
      data-blog-cover={cover.type}
      data-cover-placement="card"
    >
      <div aria-hidden="true" className="drafting-grid absolute inset-0" />
      <div aria-hidden="true" className="cover-stage text-hp-ink">
        <CoverArt cover={cover} />
      </div>
    </figure>
  );
}

function CoverArt({ cover }: { cover: CoverSpec }) {
  switch (cover.type) {
    case "refusal":
      return <RefusalCover />;
    case "guards":
      return <GuardsCover />;
    case "states":
      return <StatesCover />;
  }
}

/** One line of the code card, indented by `indent` characters. */
function CodeLine({ indent = 0, className, children }: { indent?: number; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn("-mx-1.5 block rounded-[4px] px-1.5 [overflow-wrap:anywhere]", className)}
      style={{ paddingInlineStart: `calc(${indent}ch + 0.375rem)` }}
    >
      {children}
    </span>
  );
}

/** A client calling the release route directly, and the server's refusal, as a code card. */
function RefusalCover() {
  return (
    <div className="rounded-[32px] bg-hp-plate flex h-[400px] w-[860px] flex-col gap-5 px-12 pt-11">
      <p className="m-0 font-medium text-[28px] text-hp-subtle leading-none">Blocked attempt</p>
      <div className="origin-top-left w-[380px]" data-still="" style={{ zoom: "2.05" }}>
        <span className="flex flex-col overflow-hidden rounded-[10px] p-3 text-[12px] text-hp-body leading-[1.65] shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] bg-hp-surface">
          <CodeLine>POST /milestones/m2/release</CodeLine>
          <CodeLine>{"{"}</CodeLine>
          <CodeLine indent={2}>{'"role": "client",'}</CodeLine>
          <CodeLine indent={2}>{'"state": "submitted"'}</CodeLine>
          <CodeLine>{"}"}</CodeLine>
          <CodeLine className="mt-1 bg-hp-plate font-medium text-hp-ink">{"403 role_guard · logged"}</CodeLine>
        </span>
      </div>
    </div>
  );
}

/** Lucide-style glyph on a 24px grid, drawn large inside a badge tile. */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className="size-[84px]"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

const GUARDS: { id: string; label: string; glyph: ReactNode }[] = [
  {
    id: "session",
    label: "Session",
    glyph: (
      <>
        <circle cx="7.5" cy="15.5" r="4.5" />
        <path d="m10.7 12.3 9.3-9.3" />
        <path d="m16 7 3 3" />
      </>
    ),
  },
  {
    id: "role",
    label: "Role guard",
    glyph: (
      <>
        <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  },
  {
    id: "state",
    label: "State machine",
    glyph: (
      <>
        <circle cx="5" cy="6" r="2.5" />
        <circle cx="19" cy="6" r="2.5" />
        <circle cx="12" cy="18" r="2.5" />
        <path d="M7.5 6h9" />
        <path d="m17.6 8.2-4.3 7.6" />
      </>
    ),
  },
  {
    id: "log",
    label: "Nobody can edit",
    glyph: (
      <>
        <rect height="10" rx="3" width="16" x="4" y="10.5" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </>
    ),
  },
];

/** The four guards every request passes, as a row of badge tiles. */
function GuardsCover() {
  return (
    <div className="flex size-full items-center justify-center gap-6">
      {GUARDS.map((guard) => (
        <div
          key={guard.id}
          className="flex size-[190px] flex-col items-center justify-center gap-4 rounded-[32px] bg-hp-plate"
        >
          <Glyph>{guard.glyph}</Glyph>
          <span className="font-semibold text-[24px]">{guard.label}</span>
        </div>
      ))}
    </div>
  );
}

const STATES = ["Draft", "Funded", "Submitted", "Approved", "Released"];

/** "5 states" with the milestone's states listed in order, the current one on a plate. */
function StatesCover() {
  return (
    <div className="rounded-[32px] bg-hp-plate flex h-[400px] w-[880px] items-center gap-10 px-12">
      <div className="flex flex-col gap-2.5 w-[300px] shrink-0">
        <p className="m-0 font-medium text-[26px]/none text-hp-subtle">5 states</p>
        <p className="m-0 text-balance font-display font-semibold text-[50px]/[1.02] tracking-[-0.02em]">
          No step skipped
        </p>
      </div>
      <ol className="rounded-[18px] bg-hp-surface text-hp-ink shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] m-0 flex flex-1 list-none flex-col p-3">
        {STATES.map((state, i) => (
          <li key={state} className={cn("flex h-[66px] items-center gap-5 rounded-[6px] px-4", i === 2 && "bg-hp-plate")}>
            <span className="w-6 font-semibold text-[26px] text-hp-subtle tabular-nums">{i + 1}</span>
            <span className="font-semibold text-[28px]">{state}</span>
            {i < 2 ? (
              <span className="ms-auto h-4 w-[22%] rounded-full bg-hp-well" />
            ) : i === 2 ? (
              <span className="ms-auto font-medium text-[22px] text-hp-subtle">now</span>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
