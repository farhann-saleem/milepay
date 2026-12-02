"use client";

// Version 1, freelancer overview. EditSide Studio's Overview loads with a staggered reveal and
// the KPIs count up. Then Northwind Media locks PKR 50,000 for a Shorts pack: the new row slides
// into the table, the Lately rail ticks, In escrow and Waiting for you go up and the next step
// card swaps. The cursor clicks Submit on the new row: it turns Submitted and the rail ticks again.
import { useRef } from "react";
import { AppPage, BTN_BLUE, Count, Cursor, CursorRest, KpiStrip, Lately, Money, NextStep, RowTable, TitleRow, useTimeline } from "./kit";
import { F_KPI, F_NEXT, F_RECENT, F_ROWS } from "./data";
import type { SceneProps } from "./types";

const STEPS = ["rest", "in", "funded", "toSubmit", "press", "submitted", "hold"] as const;
const WAITS = { in: 380, funded: 2100, toSubmit: 1100, press: 800, submitted: 170, hold: 1500 };

export function Scene1({ active, playing, onDone }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  const t = useTimeline(STEPS, WAITS, active, playing, onDone);
  const on = t.at("in");
  const funded = t.at("funded");
  const submitted = t.at("submitted");

  const escrow = on ? F_KPI.escrow + (funded ? 50_000 : 0) : 0;
  const waiting = on ? F_KPI.waiting + (funded ? 1 : 0) - (submitted ? 1 : 0) : 0;

  const shorts = { ...F_ROWS.shorts, ...(submitted ? { status: "submitted" as const, action: "Open", quiet: true } : {}) };
  const rows = [...(funded ? [shorts] : []), F_ROWS.finalCut, F_ROWS.podcast, F_ROWS.thumbs, F_ROWS.captions];

  const recent = [
    ...(submitted ? [{ id: "fr-shorts-sub", time: "09:55", title: "You submitted Shorts pack (5 clips)", sub: "shorts_v1.zip · 5 clips" }] : []),
    ...(funded ? [{ id: "fr-shorts-fund", time: "09:52", title: "Northwind Media locked PKR 50,000", sub: "Shorts pack (5 clips)", face: "sara" as const }] : []),
    ...F_RECENT,
  ];
  const next = funded && !submitted ? [{ id: "fn-shorts", title: "Submit work", sub: "Shorts pack · Northwind Media", link: "Submit" }, ...F_NEXT] : F_NEXT;

  const step = funded && !submitted
    ? { title: "Submit Shorts pack (5 clips)", sub: "Northwind Media locked PKR 50,000 in escrow", label: "Submit" }
    : { title: "Submit Podcast edit, ep. 12 to 14", sub: "Lumen Studios · PKR 250,000 in escrow", label: "Submit" };

  const cursor = t.at("hold") ? null : t.at("toSubmit") ? "shorts" : on ? "rest" : null;

  return (
    <AppPage
      inbox={funded && !submitted ? 5 : 4}
      main={
        <>
          <TitleRow action={<span className={BTN_BLUE}>New contract</span>} on={on} />
          <KpiStrip
            items={[
              { label: "In escrow", value: <Money value={escrow} />, flash: funded && !submitted },
              { label: "Released, 30 days", value: <Money value={on ? F_KPI.released : 0} /> },
              { label: "Waiting for you", value: <Count value={waiting} />, tone: "blue" },
              { label: "Tax, 30 days", value: <Money value={on ? F_KPI.tax : 0} /> },
            ]}
            on={on}
          />
          <NextStep count={waiting} label={step.label} on={on} sub={step.sub} title={step.title} />
          <RowTable
            on={on}
            render={(row) =>
              row.id === shorts.id
                ? { highlight: funded && !t.at("hold"), cursor: "shorts", pressed: t.is("press") }
                : {}
            }
            rows={rows}
            who="Client"
          />
        </>
      }
      overlay={
        <>
          <CursorRest />
          <Cursor pressing={t.is("press")} root={root} target={cursor} />
        </>
      }
      rail={<Lately next={next} on={on} recent={recent} />}
      role="freelancer"
      root={root}
    />
  );
}
