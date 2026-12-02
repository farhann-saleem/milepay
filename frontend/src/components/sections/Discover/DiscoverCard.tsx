// Cards shown in the /architecture preview. They keep cal.com's Discover listing card (panel on
// top, round badge on its lower edge, title, two meta lines, blurb, slot row) and put MilePay's
// trace, live feed and security layers in the panel.
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { ActivityIcon, BanIcon, CheckIcon, RouteIcon, ShieldIcon } from "./icons";
import { layers, type FeedRow, type TracedRequest } from "./data";

const spring = { type: "spring", stiffness: 380, damping: 32 } as const;

/** Green for a 2xx, red for a refusal. */
const statusTone = (status: number) =>
  status < 400 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400";

/** The card shell: panel, round icon badge, title, meta lines, blurb and a footer row. */
function Card({
  panel,
  icon,
  title,
  meta,
  line,
  blurb,
  footer,
  landscape,
  className,
}: {
  panel: ReactNode;
  icon: ReactNode;
  title: string;
  meta: ReactNode;
  line: ReactNode;
  blurb: string;
  footer: ReactNode;
  landscape: boolean;
  className?: string;
}) {
  return (
    <article className={cn("flex min-w-0 flex-col gap-3 text-left", className)}>
      <div className="relative shrink-0">
        <div className={cn("relative aspect-[16/9] overflow-hidden rounded-3xl bg-hp-chip", !landscape && "sm:aspect-[4/3]")}>
          {panel}
        </div>
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-3 grid size-11 translate-y-1/2 place-items-center rounded-full bg-hp-chip text-hp-ink ring-[3px] ring-hp-surface [&_svg]:size-[18px]"
        >
          {icon}
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5 pt-4 text-[15px] leading-snug">
        <h3 className="m-0 truncate font-semibold text-[15px] text-hp-ink" title={title}>
          {title}
        </h3>
        <p className="m-0 flex min-w-0 items-center gap-2 truncate text-hp-muted">{meta}</p>
        <p className="m-0 flex min-w-0 items-center gap-1.5 truncate text-hp-muted">{line}</p>
        <p className="m-0 mt-1.5 line-clamp-2 text-hp-muted">{blurb}</p>
      </div>
      <div className="flex min-h-7 min-w-0 items-center gap-2 overflow-hidden px-0.5 text-[13px]">{footer}</div>
    </article>
  );
}

/** Mono line inside a panel. */
const mono = "font-mono text-[12.5px] leading-[1.55]";

/** The request being traced: what was sent, then the server's answer once it lands. */
export function TraceCard({
  request,
  typed,
  read,
  landed,
  landscape = false,
}: {
  request: TracedRequest;
  /** The part of the request typed so far. */
  typed: string;
  read: boolean;
  landed: boolean;
  landscape?: boolean;
}) {
  const refused = request.status >= 400;
  return (
    <Card
      blurb="Every call passes the same checks in the same order. A refusal is stopped at the node that caught it."
      footer={
        <>
          <span className="shrink-0 font-medium text-hp-ink">Result</span>
          {landed ? (
            <span className={cn("inline-flex min-w-0 items-center gap-1 font-medium tabular-nums", statusTone(request.status))}>
              {refused ? <BanIcon className="size-3.5 shrink-0" strokeWidth={2.5} /> : <CheckIcon className="size-3.5 shrink-0" strokeWidth={2.75} />}
              <span className="truncate">
                {request.status} {refused ? request.code : "OK"}
              </span>
            </span>
          ) : (
            <span className="text-hp-muted">Tracing…</span>
          )}
        </>
      }
      icon={<RouteIcon />}
      landscape={landscape}
      line={<span className="truncate font-mono text-[13px]">{request.actor}</span>}
      meta={<span className="truncate">Next.js route handler</span>}
      panel={
        <div className={cn("absolute inset-0 flex flex-col gap-1.5 overflow-hidden p-4 text-hp-body sm:gap-2 [&>*]:shrink-0", mono)}>
          <span className="block min-h-[1.55em] truncate font-semibold text-hp-ink">{typed}</span>
          <span className="block truncate text-hp-muted">
            actor <span className="text-hp-body">{read ? request.actor : "…"}</span>
          </span>
          {/* The phone layout has less room: the state stays in the request bar only. */}
          {landscape ? null : (
            <span className="block truncate text-hp-muted">
              state <span className="text-hp-body">{read ? request.state : "…"}</span>
            </span>
          )}
          <AnimatePresence mode="popLayout">
            {landed ? (
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                className="mt-1 grid gap-1 border-t border-hp-line-2 pt-2"
                initial={{ opacity: 0, y: 8 }}
                key={request.key}
                transition={spring}
              >
                <span className={cn("block font-semibold", statusTone(request.status))}>
                  ← {request.status} {request.code}
                </span>
                <span className={cn("text-hp-body", landscape ? "truncate" : "line-clamp-2")}>{request.note}</span>
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      }
      title={request.title}
    />
  );
}

/** The live request feed: newest on top, refused rows in red. */
export function FeedCard({ rows, landscape = false }: { rows: FeedRow[]; landscape?: boolean }) {
  return (
    <Card
      blurb="The last requests from anyone in the demo. Red ones were refused and logged."
      footer={
        <>
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
            <span className="relative size-2 rounded-full bg-emerald-500" />
          </span>
          <span className="font-medium text-hp-ink">Live</span>
          <span className="truncate text-hp-muted">{rows.length} latest</span>
        </>
      }
      icon={<ActivityIcon />}
      landscape={landscape}
      line={<span className="truncate font-mono text-[13px]">request_log</span>}
      meta={<span className="truncate">Supabase Realtime</span>}
      panel={
        <ul className={cn("absolute inset-0 m-0 flex list-none flex-col gap-1.5 overflow-hidden p-3 [&>*]:shrink-0", mono)}>
          <AnimatePresence initial={false}>
            {rows.map((row) => (
              <motion.li
                animate={{ opacity: 1, y: 0 }}
                className="grid min-w-0 gap-px rounded-xl bg-hp-surface px-2.5 py-1.5"
                initial={{ opacity: 0, y: -10 }}
                key={row.key}
                layout
                transition={spring}
              >
                <span className="flex min-w-0 items-baseline gap-2">
                  <b className={cn("shrink-0 font-semibold", statusTone(row.status))}>{row.status}</b>
                  <span className="truncate text-hp-ink">{row.route}</span>
                </span>
                <span className="truncate text-[11.5px] text-hp-muted">{row.who}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      }
      title="Live request feed"
    />
  );
}

/** The two security layers: what the app checks, and what holds even if the app has a bug. */
export function LayersCard({ landscape = false }: { landscape?: boolean }) {
  return (
    <Card
      blurb="What the app checks first, and what still holds if the app has a bug."
      footer={
        <>
          <ShieldIcon className="size-3.5 shrink-0 text-hp-ink" strokeWidth={2.25} />
          <span className="font-medium text-hp-ink">Both layers</span>
          <span className="truncate text-hp-muted">on every call</span>
        </>
      }
      icon={<ShieldIcon />}
      landscape={landscape}
      line={<span className="truncate">Postgres RLS, trigger, hash chain</span>}
      meta={<span className="truncate">App + database</span>}
      panel={
        <div className="absolute inset-0 flex flex-col gap-3 overflow-hidden p-4 [&>*]:shrink-0">
          {layers.map((layer) => (
            <div className="grid gap-1" key={layer.title}>
              <span className="text-[12px] font-semibold text-hp-ink">{layer.title}</span>
              {layer.items.map((item) => (
                <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] leading-[1.45] text-hp-body" key={item}>
                  <CheckIcon className="size-3 shrink-0 text-emerald-700 dark:text-emerald-400" strokeWidth={3} />
                  <span className="truncate">{item}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      }
      title="Two security layers"
    />
  );
}
