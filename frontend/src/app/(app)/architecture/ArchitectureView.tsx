"use client";

// /architecture: "Stack & API flow" (ported from the prototype's pages/system.js to the cal.com
// style). The stack, one request traced through the checks, the API routes, both security
// layers, a live request feed from the engine's request log (updates when you act in another
// tab) and attack buttons that try to break the rules. Readable signed in or out: signed out,
// the attacks run as a demo account you pick.
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/app/Button";
import { Panel } from "@/components/app/Card";
import { Skeleton } from "@/components/app/EmptyState";
import { AlertIcon, ArrowUpRightIcon, CircleCheckIcon, RefreshIcon, ShieldIcon } from "@/components/app/icons";
import { ChainStatus } from "@/components/app/milestone/ActivityLog";
import { BanIcon, ChainBrokenIcon, ServerIcon, ZapIcon } from "@/components/app/milestone/icons";
import { PageHeader } from "@/components/app/PageHeader";
import { SegmentedTabs } from "@/components/app/Tabs";
import { cn } from "@/lib/cn";
import { NODES } from "@/lib/milepay/constants";
import { visibleMilestone } from "@/lib/milepay/engine";
import { useChain, useMilePay, useRequestFeed, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { milestonesFor } from "@/lib/milepay/selectors";
import { actions, api, getSnapshot, resetDemo } from "@/lib/milepay/store";
import type { ApiResult, Session } from "@/lib/milepay/types";
import { RequestFlow } from "./RequestFlow";

/* ------------------------------------------------------------------ data */

const STACK: { layer: string; name: string; detail: string }[] = [
  { layer: "Frontend", name: "Next.js on Vercel", detail: "Screens and routes for each role" },
  { layer: "API", name: "Next.js route handlers", detail: "Validation, rate limits, role guard" },
  { layer: "Database + auth", name: "Supabase Postgres", detail: "Row level security, state and tax functions" },
  { layer: "Files", name: "Cloudinary", detail: "Watermarked previews; originals private until release" },
  { layer: "Scope check", name: "Rules → Gemini API", detail: "Flags new work in revision notes" },
];

const ROUTES: { method: string; path: string; who: string; refuses: string }[] = [
  { method: "POST", path: "/contracts", who: "Client or freelancer", refuses: "422 invalid input" },
  { method: "POST", path: "/contracts/:id/accept", who: "The invited side", refuses: "403 · 404 · 409" },
  { method: "GET", path: "/milestones/:id", who: "Its two parties", refuses: "404 row level security" },
  { method: "POST", path: "/milestones/:id/fund", who: "Client", refuses: "403 · 404 · 409 · 423" },
  { method: "POST", path: "/milestones/:id/submit", who: "Freelancer", refuses: "403 · 404 · 409 · 423" },
  { method: "POST", path: "/milestones/:id/approve", who: "Client (releases automatically)", refuses: "403 · 404 · 409 · 423" },
  { method: "POST", path: "/milestones/:id/revision", who: "Client", refuses: "202 → change request" },
  { method: "POST", path: "/milestones/:id/release", who: "System only", refuses: "403 for everyone else" },
  { method: "POST", path: "/milestones/:id/dispute", who: "Either party", refuses: "409 not in escrow" },
  { method: "POST", path: "/change-requests/:id/quote", who: "Freelancer", refuses: "403 · 409 quoted" },
  { method: "POST", path: "/change-requests/:id/decline", who: "Client", refuses: "403 · 409" },
  { method: "GET", path: "/tax/:milestoneId", who: "Its two parties", refuses: "404" },
  { method: "GET", path: "/ledger/verify", who: "Anyone signed in", refuses: "401" },
  { method: "UPDATE", path: "ledger_entries", who: "Nobody", refuses: "403 add only" },
];

const APP_SECURITY = [
  "Login session checked on every request",
  "Input validation on every form and route",
  "State rules: no skipped steps",
  "Rate limits on money actions",
  "Tax maths never trusted from the browser",
];

const ARCH_SECURITY = [
  "Row level security: own contracts only",
  "Ledger table only accepts new rows (database trigger)",
  "Hash chain across every ledger entry",
  "Secret keys only on the server",
  "Original files private until release",
];

/** Demo accounts the attacks run as when nobody is signed in. */
const DEMO_ACTORS = {
  client: { session: { user: "nm", role: "client" } as Session, label: "Northwind Media" },
  freelancer: { session: { user: "es", role: "freelancer" } as Session, label: "EditSide Studio" },
};

type AttackKey = "release" | "skip" | "peek" | "tamper" | "corrupt";

const ATTACKS: { key: AttackKey; label: string; what: string }[] = [
  { key: "release", label: "Release money without approval", what: "POST /milestones/:id/release as you" },
  { key: "skip", label: "Skip a step", what: "Approve before submit, or submit before funding" },
  { key: "peek", label: "Open another client's contract", what: "GET a milestone you're not a party to" },
  { key: "tamper", label: "Edit the ledger", what: "UPDATE a past ledger row through the app" },
  { key: "corrupt", label: "Change a row directly", what: "Edit the database, bypassing the trigger" },
];

interface AttackOutcome {
  key: AttackKey | "reset";
  result: ApiResult;
  verdict: string;
  blocked: boolean;
  href?: string;
  /** Run counter: replays the entrance animation for repeated results. */
  n?: number;
}

/* ----------------------------------------------------------------- attacks */

function runAttack(key: AttackKey, session: Session): AttackOutcome {
  const db = getSnapshot().db;
  const mine = milestonesFor(db, session.user);
  const free = mine.filter((m) => !m.disputed);
  const stopAt = () => {
    const last = getSnapshot().db.requests.at(-1);
    return last ? NODES[last.stop] : "the engine";
  };

  if (key === "release") {
    const t = free.find((m) => m.state === "submitted") ?? free.find((m) => m.state === "funded") ?? mine[0];
    const r = api("POST", `/milestones/${t?.id ?? "m0"}/release`, {}, session);
    return { key, result: r, blocked: !r.ok, verdict: r.ok ? "Released" : `Blocked by the ${stopAt()}`, href: t ? routes.milestone(t.id) : undefined };
  }
  if (key === "skip") {
    const t =
      session.role === "client"
        ? (free.find((m) => m.state === "draft") ?? free.find((m) => m.state === "funded") ?? mine[0])
        : (free.find((m) => m.state === "draft") ?? free.find((m) => m.state === "released") ?? mine[0]);
    const path = `/milestones/${t?.id ?? "m0"}/${session.role === "client" ? "approve" : "submit"}`;
    const r = api("POST", path, {}, session);
    return { key, result: r, blocked: !r.ok, verdict: r.ok ? "Moved" : `Blocked by the ${stopAt()}`, href: t ? routes.milestone(t.id) : undefined };
  }
  if (key === "peek") {
    const t = db.milestones.find((m): boolean => !visibleMilestone(db, m, session));
    const r = api("GET", `/milestones/${t?.id ?? "m0"}`, undefined, session);
    return { key, result: r, blocked: !r.ok, verdict: r.ok ? "Visible" : "Hidden by row level security", href: t ? routes.milestone(t.id) : undefined };
  }
  if (key === "tamper") {
    const r = api("POST", "/ledger/tamper", { entry: 5 }, session);
    return { key, result: r, blocked: !r.ok, verdict: "The trigger refused it: the ledger only accepts new rows" };
  }
  actions.corruptLedger();
  const r = api("GET", "/ledger/verify", undefined, session);
  const broken = r.code === "chain_broken";
  return {
    key,
    result: { ...r, ok: !broken, status: broken ? 409 : r.status },
    blocked: broken,
    verdict: broken ? "Detected: the hash chain no longer verifies" : "No released row to change",
  };
}

/* -------------------------------------------------------------------- view */

export function ArchitectureView() {
  const { hydrated } = useMilePay();
  const { user } = useSession();
  const chain = useChain();
  const feed = useRequestFeed(8);
  const [selected, setSelected] = useState<number | null>(null);
  const [as, setAs] = useState<"client" | "freelancer">("client");
  const [outcome, setOutcome] = useState<AttackOutcome | null>(null);
  const runs = useRef(0);

  const session: Session = user ? { user: user.id, role: user.role } : DEMO_ACTORS[as].session;
  const actorLabel = user ? user.name : DEMO_ACTORS[as].label;
  const traced = (selected !== null ? feed.find((r) => r.id === selected) : null) ?? feed[0] ?? null;
  const refused = feed.filter((r) => r.status >= 400).length;

  const attack = (key: AttackKey) => {
    setSelected(null);
    const result = runAttack(key, session);
    runs.current += 1;
    setOutcome({ ...result, n: runs.current });
  };
  const reset = () => {
    resetDemo();
    setSelected(null);
    runs.current += 1;
    setOutcome({ n: runs.current, key: "reset", blocked: false, verdict: "Fresh demo data", result: { ok: true, status: 200, code: "reset", note: "Demo data reset. The chain verifies again." } });
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        actions={
          user ? (
            <Button href={routes.dashboard} tone="gray">
              Back to dashboard
            </Button>
          ) : (
            <>
              <Button href={routes.signIn()} tone="gray">
                Sign in
              </Button>
              <Button href={routes.signUp()} tone="dark">
                Try the app
              </Button>
            </>
          )
        }
        description="How MilePay is built, and how every request is checked before it touches the money. This page reads live traffic: act in another tab and watch it arrive."
        overline="Architecture"
        title="Stack & API flow"
      />

      <p className="m-0 -mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] leading-5 text-hp-muted">
        <span>
          <ServerIcon className="mr-1.5 inline-block size-3.5 align-[-2px] text-hp-ink" />
          Demo engine running in your browser (<span className="font-mono text-[12px]">src/lib/milepay</span>), same rules as the real API
        </span>
        {hydrated ? <ChainStatus brokenAt={chain.ok ? undefined : chain.brokenAt} count={chain.count} ok={chain.ok} /> : null}
      </p>

      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-3">
        <Panel
          className="desktop:col-span-2"
          description="Every call passes the same checks in the same order. A refused call stops at the node that caught it and is written to the log."
          id="flow"
          title="One request, end to end"
        >
          {hydrated ? <RequestFlow req={traced} /> : <Skeleton className="h-48 rounded-[12px]" />}
        </Panel>
        <Panel description="What runs where in production." id="stack" title="Stack">
          <ol className="m-0 grid list-none gap-0 p-0">
            {STACK.map((s) => (
              <li className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 border-b border-hp-line py-2.5 first:pt-0 last:border-b-0 last:pb-0" key={s.layer}>
                <span className="text-[13px] leading-5 text-hp-muted">{s.layer}</span>
                <span className="min-w-0">
                  <span className="block text-[14px] leading-5 font-medium text-hp-ink">{s.name}</span>
                  <span className="block text-[13px] leading-5 text-hp-muted">{s.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-2">
        <Panel
          action={
            <Button onClick={reset} size="sm" tone="gray">
              <RefreshIcon />
              Reset demo data
            </Button>
          }
          bodyClassName="grid content-start gap-4"
          description="Each button sends a real call. Every one should be refused."
          id="attacks"
          title="Try to break it"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-[13px] leading-5 text-hp-muted">
              Acting as <span className="font-medium text-hp-ink">{hydrated ? actorLabel : "…"}</span>
              {user ? ` (${user.role})` : ""}
            </p>
            {!user && hydrated ? (
              <SegmentedTabs
                items={[
                  { value: "client", label: "Client" },
                  { value: "freelancer", label: "Freelancer" },
                ]}
                label="Attack as"
                onValueChange={setAs}
                size="sm"
                value={as}
              />
            ) : null}
          </div>
          <ul className="m-0 grid list-none gap-2 p-0">
            {ATTACKS.map((a) => (
              <li key={a.key}>
                <button
                  className="group flex w-full min-w-0 items-center gap-3 rounded-[12px] bg-hp-plate px-3 py-2.5 text-left shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] transition-[background-color,box-shadow] duration-150 ease-out hover:bg-destructive/[0.06] hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--destructive)_40%,transparent)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.995] disabled:opacity-64 motion-reduce:transition-none"
                  disabled={!hydrated}
                  onClick={() => attack(a.key)}
                  type="button"
                >
                  <ZapIcon className="size-4 shrink-0 text-destructive-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] leading-5 font-medium text-hp-ink">{a.label}</span>
                    <span className="block truncate text-[12px] leading-4 text-hp-muted">{a.what}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Outcome outcome={outcome} />
        </Panel>

        <Panel
          action={
            <Link
              className="inline-flex items-center gap-1 rounded-md text-[13px] leading-5 font-medium text-hp-ink underline decoration-hp-line-2 underline-offset-4 transition-colors hover:decoration-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              href={user ? routes.dashboard : routes.signIn()}
              rel="noopener"
              target="_blank"
            >
              Open the app in a new tab
              <ArrowUpRightIcon className="size-3.5" />
            </Link>
          }
          description={
            hydrated ? (
              <span className="tabular-nums">
                Last {feed.length} requests from anyone in this demo · {refused} refused
              </span>
            ) : (
              "Loading…"
            )
          }
          id="feed"
          title="Live request feed"
        >
          {!hydrated ? (
            <div className="grid gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton className="h-14 rounded-[10px]" key={i} />
              ))}
            </div>
          ) : feed.length ? (
            <ol aria-label="Requests, newest first" aria-live="polite" className="m-0 grid list-none gap-0 p-0">
              {feed.map((r) => {
                const bad = r.status >= 400;
                const on = traced?.id === r.id;
                return (
                  <li className="border-b border-hp-line last:border-b-0" key={r.id}>
                    <button
                      aria-pressed={on}
                      className={cn(
                        "grid w-full min-w-0 grid-cols-[64px_minmax(0,1fr)] gap-x-3 rounded-[8px] px-2 py-2.5 text-left transition-colors duration-150 animate-in fade-in slide-in-from-top-1 duration-300 hover:bg-foreground/[0.03] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:animate-none",
                        on && "bg-foreground/[0.04]",
                      )}
                      onClick={() => setSelected(r.id)}
                      type="button"
                    >
                      <span className={cn("inline-flex items-start gap-1 font-mono text-[13px] leading-5 font-semibold tabular-nums", bad ? "text-destructive-foreground" : "text-success-foreground")}>
                        {bad ? <BanIcon className="mt-0.5 size-3.5 shrink-0" /> : <CircleCheckIcon className="mt-0.5 size-3.5 shrink-0" />}
                        {r.status}
                      </span>
                      <span className="grid min-w-0 gap-0.5">
                        <span className="min-w-0 truncate font-mono text-[12px] leading-5 text-hp-ink">
                          {r.method} {r.path}
                        </span>
                        <span className="min-w-0 truncate text-[13px] leading-5 text-hp-body">{r.note}</span>
                        <span className="text-[12px] leading-4 text-hp-muted tabular-nums">
                          {new Date(r.at).toLocaleTimeString("en-GB")} · {r.actor} · {bad ? `stopped at ${NODES[r.stop]}` : `${r.code}`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="m-0 text-[13px] leading-5 text-hp-muted">No requests yet. Try an attack, or act in the app.</p>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-3">
        <Panel className="desktop:col-span-2" description="Each route allows one role and one state change." id="routes" title="API routes">
          <div className="-mx-5 overflow-x-auto px-5 max-tablet:-mx-4 max-tablet:px-4">
            <table className="w-full min-w-[560px] border-collapse text-left text-[13px] leading-5 text-hp-ink">
              <thead>
                <tr className="border-b border-hp-line text-hp-muted">
                  <th className="h-9 pr-3 font-normal" scope="col">
                    Method
                  </th>
                  <th className="h-9 px-3 font-normal" scope="col">
                    Path
                  </th>
                  <th className="h-9 px-3 font-normal" scope="col">
                    Who
                  </th>
                  <th className="h-9 pl-3 font-normal" scope="col">
                    Refuses with
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROUTES.map((r) => (
                  <tr className="border-b border-hp-line last:border-b-0" key={r.method + r.path}>
                    <td className="py-2 pr-3 font-mono text-[12px] font-semibold text-hp-muted">{r.method}</td>
                    <td className="px-3 py-2 font-mono text-[12px]">{r.path}</td>
                    <td className="px-3 py-2">{r.who}</td>
                    <td className="py-2 pl-3 text-hp-muted tabular-nums">{r.refuses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="grid content-start gap-6">
          <SecurityList description="What the app checks before doing anything." items={APP_SECURITY} title="Application security" />
          <SecurityList description="What still holds if the app has a bug." items={ARCH_SECURITY} title="Architecture security" />
        </div>
      </div>
    </div>
  );
}

function SecurityList({ title, description, items }: { title: string; description: string; items: string[] }) {
  return (
    <Panel description={description} title={title}>
      <ul className="m-0 grid list-none gap-2 p-0">
        {items.map((x) => (
          <li className="flex items-start gap-2 text-[14px] leading-5 text-hp-ink" key={x}>
            <ShieldIcon className="mt-0.5 size-4 shrink-0 text-success-foreground" />
            {x}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Outcome({ outcome }: { outcome: AttackOutcome | null }): ReactNode {
  if (!outcome) return <p className="m-0 text-[13px] leading-5 text-hp-muted">Pick an attack. The result and its trace show up here and in the feed.</p>;
  const { result: r, blocked, verdict } = outcome;
  const good = blocked || outcome.key === "reset";
  const Icon = outcome.key === "corrupt" && blocked ? ChainBrokenIcon : good ? ShieldIcon : AlertIcon;
  return (
    <div
      className={cn(
        "grid gap-1 rounded-[12px] px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] animate-in fade-in slide-in-from-top-1 duration-300 motion-reduce:animate-none",
        good ? "bg-hp-plate" : "bg-destructive/[0.06]",
      )}
      key={outcome.n ?? 0}
      role="status"
    >
      <p className={cn("m-0 flex items-center gap-2 text-[14px] leading-5 font-medium", outcome.key === "corrupt" && blocked ? "text-destructive-foreground" : good ? "text-success-foreground" : "text-destructive-foreground")}>
        <Icon className="size-4 shrink-0" />
        {verdict}
      </p>
      <p className="m-0 text-[13px] leading-5 text-hp-body">
        <span className="font-mono text-[12px] font-semibold tabular-nums">
          {r.status} {r.code}
        </span>{" "}
        · {r.note}
        {outcome.key === "corrupt" && blocked ? ". Reset the demo data to repair it." : ""}
      </p>
      {outcome.href && outcome.key === "peek" ? (
        <Link className="w-fit rounded-md text-[13px] leading-5 font-medium text-hp-ink underline decoration-hp-line-2 underline-offset-4 hover:decoration-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" href={outcome.href}>
          Open that page yourself
        </Link>
      ) : null}
    </div>
  );
}
