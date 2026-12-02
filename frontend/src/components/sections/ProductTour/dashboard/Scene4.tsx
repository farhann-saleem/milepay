"use client";

// Version 4, both sides. Sara's dashboard (client, left) and EditSide Studio's (freelancer,
// right) side by side, stacked on phones, with contract #0042's steps across the top. The
// freelancer clicks Submit: both rows turn Submitted and Sara's Review button lights up. Sara
// clicks Review, the watermarked preview opens under the row, she clicks Approve and release:
// both rows turn Approved, then Released, PKR 149,625 travels across to EditSide and the
// numbers on both sides move together.
import { useRef, type ComponentProps, type ReactNode } from "react";
import { motion } from "motion/react";
import { Face } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { CheckIcon, LockIcon, UnlockIcon } from "@/components/app/icons";
import { InfoIcon } from "@/components/app/kit/icons";
import {
  ACCOUNTS,
  BTN_BLUE,
  CARD,
  Cursor,
  CursorRest,
  EASE_HP,
  EYEBROW,
  Lately,
  Money,
  PRESSED,
  RowTable,
  SWAP,
  Sidebar,
  U_VARS,
  pkr,
  useAnchor,
  useFit,
  useTimeline,
  type Recent,
  type Role,
  type RowData,
  type Status,
} from "./kit";
import { C_KPI, C_RECENT, C_ROWS, F_KPI, F_RECENT, F_ROWS, FINAL_CUT } from "./data";
import type { SceneProps } from "./types";

const STEPS = [
  "rest",
  "in",
  "toSubmit",
  "pressSubmit",
  "submitted",
  "toReview",
  "pressReview",
  "reviewing",
  "toApprove",
  "pressApprove",
  "approved",
  "released",
  "hold",
] as const;
const WAITS = {
  in: 380,
  toSubmit: 1200,
  pressSubmit: 800,
  submitted: 170,
  toReview: 1300,
  pressReview: 800,
  reviewing: 170,
  toApprove: 1000,
  pressApprove: 800,
  approved: 170,
  released: 750,
  hold: 2400,
};

const STATES: { id: Status; label: string }[] = [
  { id: "funded", label: "Funded" },
  { id: "submitted", label: "Submitted" },
  { id: "approved", label: "Approved" },
  { id: "released", label: "Released" },
];

/** Contract #0042's four steps, shared by both sides. */
function Stepper({ state }: { state: Status }) {
  const at = STATES.findIndex((s) => s.id === state);
  const { tier } = useFit();
  return (
    <ol className="m-0 flex min-w-0 flex-1 list-none items-center gap-1.5 p-0 text-[12px] leading-4 font-medium">
      {STATES.map((s, i) => {
        const done = i <= at;
        return (
          <li className={cn("flex min-w-0 items-center gap-1.5", i > 0 && "flex-1")} key={s.id}>
            {i > 0 && (
              <span className="relative h-px min-w-2 flex-1 overflow-hidden bg-(--u-line)">
                <span className={cn("absolute inset-y-0 left-0 bg-(--u-blue) transition-[width] duration-500 ease-hp", i <= at ? "w-full" : "w-0")} />
              </span>
            )}
            <span
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full transition-[background-color,box-shadow] duration-300 ease-hp",
                done ? "bg-(--u-blue) text-white" : "shadow-[inset_0_0_0_1.5px_var(--u-line)]",
              )}
            >
              {done && <CheckIcon className="size-2.5" strokeWidth={3.5} />}
            </span>
            <span className={cn("whitespace-nowrap", done ? "text-(--u-ink)" : "text-(--u-muted)", tier === "narrow" && i !== at && "hidden")}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Two KPI cells in one card. */
function KpiPair({ items }: { items: { label: string; value: ReactNode; flash?: boolean }[] }) {
  return (
    <div className={cn(CARD, "grid grid-cols-2 overflow-hidden")}>
      {items.map((k, i) => (
        <div className={cn("grid min-w-0 gap-0.5 px-4 pt-3 pb-2.5 transition-colors duration-500 ease-hp", i > 0 && "border-l border-(--u-line)", k.flash && "bg-(--u-blue-soft)")} key={k.label}>
          <span className="flex items-center gap-1 truncate text-[13px] leading-[18px] text-(--u-muted)">
            {k.label}
            <InfoIcon className="size-3 shrink-0" />
          </span>
          <span className="truncate font-display text-[20px] leading-7 tracking-[-0.02em] tabular-nums">{k.value}</span>
        </div>
      ))}
    </div>
  );
}

/** One side's dashboard: compact sidebar, who it is, two KPIs, the rows and the latest events. */
function Pane({
  role,
  on,
  i,
  kpis,
  rows,
  render,
  after,
  recent,
}: {
  role: Role;
  on: boolean;
  i: number;
  kpis: { label: string; value: ReactNode; flash?: boolean }[];
  rows: RowData[];
  render: NonNullable<ComponentProps<typeof RowTable>["render"]>;
  after?: (row: RowData) => ReactNode;
  recent: Recent[];
}) {
  const { tier } = useFit();
  const account = ACCOUNTS[role];
  return (
    <div
      className={cn(
        "flex min-h-0 min-w-0 flex-1 overflow-hidden rounded-[16px] border border-(--u-line) bg-(--u-page) transition-[opacity,translate] duration-500 ease-hp motion-reduce:transition-none",
        on ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
      )}
      style={{ transitionDelay: on ? `${i * 90}ms` : "0ms" }}
    >
      {tier === "wide" && <Sidebar compact role={role} />}
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 [&>*]:shrink-0">
        <div className="flex items-center gap-2.5">
          <Face size={30} who={account.face} />
          <span className="grid min-w-0">
            <span className="truncate text-[15px] leading-5 font-semibold">{account.name}</span>
            <span className="truncate text-[12px] leading-4 text-(--u-muted)">{role === "client" ? "Client · Northwind Media" : "Freelancer · video agency"}</span>
          </span>
          <span className={cn(EYEBROW, "ml-auto")}>{role === "client" ? "Pays" : "Delivers"}</span>
        </div>
        <KpiPair items={kpis} />
        <RowTable dense after={after} on render={render} rows={rows} who={role === "client" ? "Freelancer" : "Client"} />
        {tier !== "narrow" && <Lately max={2} on recent={recent} title="Recent activity" />}
      </div>
    </div>
  );
}

/** Sara's inline review under the row: the watermarked preview and the release button. */
function ReviewDrawer({ open, approved, pressing }: { open: boolean; approved: boolean; pressing: boolean }) {
  return (
    <motion.div
      animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
      className="overflow-hidden"
      initial={false}
      transition={{ duration: 0.5, ease: EASE_HP }}
    >
      <div className="flex items-center gap-3 border-b border-(--u-line) bg-(--u-plate) px-4 py-3">
        <span className="relative aspect-video w-[104px] shrink-0 overflow-hidden rounded-[8px] bg-(--u-line)">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" className="absolute inset-0 size-full object-cover" decoding="async" loading="lazy" src="/milepay/film/photographer-street-tall.webp" />
          <span className="absolute inset-0 bg-black/35" />
          <span className={cn("absolute inset-0 grid -rotate-12 place-items-center text-[8px] font-semibold tracking-[0.06em] text-white/70 transition-opacity duration-500", approved && "opacity-0")}>MILEPAY · NOT APPROVED</span>
        </span>
        <span className="grid min-w-0 flex-1 gap-2">
          <span className="truncate text-[12px] leading-4 text-(--u-muted) tabular-nums">
            EditSide gets {pkr(FINAL_CUT.net)} · {pkr(FINAL_CUT.tax)} tax
          </span>
          <span className={cn(BTN_BLUE, "h-8 w-fit rounded-[8px] px-3.5 text-[13px]", pressing && PRESSED)} data-cursor="approve">
            <span className={cn("inline-flex items-center gap-1.5", SWAP)} key={String(approved)}>
              {approved && <CheckIcon />}
              {approved ? "Approved" : "Approve and release"}
            </span>
          </span>
        </span>
      </div>
    </motion.div>
  );
}

export function Scene4({ active, playing, onDone }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const { tier } = useFit();
  const t = useTimeline(STEPS, WAITS, active, playing, onDone);
  const on = t.at("in");
  const submitted = t.at("submitted");
  const approved = t.at("approved");
  const released = t.at("released");
  const state: Status = released ? "released" : approved ? "approved" : submitted ? "submitted" : "funded";
  const flash = released && !t.at("hold");

  const clientRow: RowData = {
    ...C_ROWS.editside,
    status: state,
    action: released || approved ? "Receipt" : submitted ? "Review" : "Open",
    quiet: !submitted || approved,
  };
  const freelancerRow: RowData = {
    ...F_ROWS.finalCut,
    status: state,
    action: released ? "Receipt" : submitted ? "Open" : "Submit",
    quiet: submitted,
  };

  const clientRecent: Recent[] = [
    ...(released ? [{ id: "s4c-rel", time: "09:55", title: "You released PKR 150,000", sub: "EditSide Studio · Final cut", face: "hamza" as const }] : []),
    ...(submitted ? [{ id: "s4c-sub", time: "09:54", title: "EditSide Studio submitted Final cut", sub: "final_cut_v3.mp4 · watermarked", face: "hamza" as const }] : []),
    ...C_RECENT.slice(1),
  ];
  const freelancerRecent: Recent[] = [
    ...(released ? [{ id: "s4f-rel", time: "09:55", title: `${pkr(FINAL_CUT.net)} released to you`, sub: `Northwind Media approved · ${pkr(FINAL_CUT.tax)} tax`, face: "sara" as const }] : []),
    ...(submitted ? [{ id: "s4f-sub", time: "09:54", title: "You submitted Final cut", sub: "final_cut_v3.mp4 · version 3" }] : []),
    ...F_RECENT.slice(1),
  ];

  // The released amount travels from Sara's row to EditSide's.
  const from = useAnchor(root, "c-amount", on);
  const to = useAnchor(root, "f-amount", on);

  const cursor = t.at("hold") || released
    ? null
    : t.at("toApprove")
      ? "approve"
      : t.at("toReview")
        ? "review"
        : t.at("toSubmit")
          ? "submit"
          : on
            ? "rest"
            : null;

  return (
    <div className={cn("relative flex size-full flex-col gap-3 overflow-hidden bg-(--u-plate) p-4 font-sans text-(--u-ink) antialiased", U_VARS, tier === "narrow" && "gap-2.5 p-3")} ref={root}>
      <div
        className={cn(
          CARD,
          "flex shrink-0 items-center gap-4 px-4 py-2.5 transition-[opacity,translate] duration-500 ease-hp motion-reduce:transition-none",
          on ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
          tier === "narrow" && "gap-3 px-3",
        )}
      >
        <span className="grid min-w-0 shrink-0">
          <span className="truncate text-[13px] leading-[18px] font-semibold">Contract #0042</span>
          <span className="truncate text-[12px] leading-4 text-(--u-muted) tabular-nums">{tier === "narrow" ? "PKR 150,000" : "Final cut, colour, captions · PKR 150,000"}</span>
        </span>
        <Stepper state={state} />
      </div>
      <div className={cn("flex min-h-0 flex-1 gap-3", tier === "narrow" && "flex-col gap-2.5")}>
        <Pane
          after={(row) => (row.id === clientRow.id ? <ReviewDrawer approved={approved} open={t.at("reviewing") && !released} pressing={t.is("pressApprove")} /> : null)}
          i={1}
          kpis={[
            { label: "Locked", value: <Money value={released ? C_KPI.escrow - FINAL_CUT.gross : C_KPI.escrow} />, flash },
            { label: "Paid (30 days)", value: <Money value={released ? C_KPI.paid + FINAL_CUT.gross : C_KPI.paid} />, flash },
          ]}
          on={on}
          recent={clientRecent}
          render={(row) =>
            row.id === clientRow.id ? { cursor: "review", pressed: t.is("pressReview"), amountAnchor: "c-amount", highlight: submitted && !t.at("reviewing") && !t.at("hold") } : {}
          }
          role="client"
          rows={tier === "narrow" ? [clientRow] : [clientRow, C_ROWS.ayesha]}
        />
        <Pane
          i={2}
          kpis={[
            { label: "Locked", value: <Money value={released ? F_KPI.escrow - FINAL_CUT.gross : F_KPI.escrow} />, flash },
            { label: "Paid (30 days)", value: <Money value={released ? F_KPI.released + FINAL_CUT.gross : F_KPI.released} />, flash },
          ]}
          on={on}
          recent={freelancerRecent}
          render={(row) =>
            row.id === freelancerRow.id ? { cursor: "submit", pressed: t.is("pressSubmit"), amountAnchor: "f-amount", highlight: released && !t.at("hold") } : {}
          }
          role="freelancer"
          rows={tier === "narrow" ? [freelancerRow] : [freelancerRow, F_ROWS.podcast]}
        />
      </div>

      {from && to && (
        <motion.span
          animate={released && !t.at("hold") ? { x: [from.x, to.x], y: [from.y, to.y], opacity: [0, 1, 1, 0], scale: [0.9, 1, 1, 0.95] } : { x: from.x, y: from.y, opacity: 0 }}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-20 -translate-x-1/2 -translate-y-1/2"
          initial={false}
          transition={released ? { duration: 1.1, ease: EASE_HP, opacity: { duration: 1.1, times: [0, 0.12, 0.8, 1] } } : { duration: 0 }}
        >
          <span className="flex items-center gap-1.5 rounded-[8px] bg-(--u-blue) px-2.5 py-1.5 text-[12px] leading-4 font-semibold whitespace-nowrap text-white shadow-[0_8px_20px_-8px_rgb(0_0_0/0.4)] tabular-nums">
            {released ? <UnlockIcon className="size-3.5" /> : <LockIcon className="size-3.5" />}
            {pkr(FINAL_CUT.net)}
          </span>
        </motion.span>
      )}
      <CursorRest />
      <Cursor pressing={t.is("pressSubmit") || t.is("pressReview") || t.is("pressApprove")} root={root} target={cursor} />
    </div>
  );
}
