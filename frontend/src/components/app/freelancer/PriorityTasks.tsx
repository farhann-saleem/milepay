"use client";

// LoopAI's "Priority tasks" card in MilePay terms: submit work, quote a change request, chase
// funding, reply to a dispute, accept an invitation. Most urgent first; the first row is tinted.
import Link from "next/link";
import { useState, type ComponentType, type SVGProps } from "react";
import { cn } from "@/lib/cn";
import { formatDue, formatPKR } from "@/lib/milepay/format";
import { usePriorityTasks } from "@/lib/milepay/hooks";
import type { PriorityTask, TaskKind } from "@/lib/milepay/selectors";
import { Avatar } from "../Avatar";
import { Panel } from "../Card";
import { EmptyState } from "../EmptyState";
import { CalendarIcon, ChevronRightIcon, CircleCheckIcon, DashedCircleIcon, SnowflakeIcon, UploadIcon, UsersIcon } from "../icons";
import { FOCUS_RING } from "../styles";
import { ClockIcon, ReceiptIcon } from "./icons";
import { REVEAL, stagger } from "./motion";
import { ShowMore } from "./parts";

const KIND: Record<TaskKind, { Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string }> = {
  dispute_open: { Icon: SnowflakeIcon, tone: "text-hp-muted" },
  quote: { Icon: ReceiptIcon, tone: "text-hp-accent-ink" },
  submit: { Icon: UploadIcon, tone: "text-hp-ink" },
  accept: { Icon: UsersIcon, tone: "text-hp-ink" },
  chase_funding: { Icon: ClockIcon, tone: "text-hp-muted" },
  awaiting_acceptance: { Icon: DashedCircleIcon, tone: "text-hp-muted" },
  awaiting_quote: { Icon: DashedCircleIcon, tone: "text-hp-muted" },
  review: { Icon: CircleCheckIcon, tone: "text-hp-ink" },
  fund: { Icon: ClockIcon, tone: "text-hp-ink" },
  fund_change: { Icon: ReceiptIcon, tone: "text-hp-ink" },
};

function TaskRow({ task, now, first }: { task: PriorityTask; now: number; first: boolean }) {
  const { Icon, tone } = KIND[task.kind];
  return (
    <Link
      className={cn(
        "group grid grid-cols-[32px_minmax(0,1fr)_16px] items-start gap-3 rounded-[14px] px-3 py-3 no-underline transition-colors duration-150 hover:bg-foreground/[0.04]",
        first && "bg-hp-plate shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
        FOCUS_RING,
      )}
      href={task.href}
    >
      <span className={cn("relative grid size-8 place-items-center rounded-full bg-hp-raised shadow-hp-raised", tone)}>
        <Icon className="size-4" strokeWidth={2.25} />
      </span>
      <span className="grid min-w-0 gap-0.5">
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="text-[14px] leading-5 font-medium text-hp-ink">{task.title}</span>
          {task.due && task.milestone?.state !== "released" ? (
            <span className="inline-flex items-center gap-1 text-[12px] leading-4 text-hp-muted tabular-nums">
              <CalendarIcon className="size-3" />
              {formatDue(task.due, now)}
            </span>
          ) : null}
          {task.amount ? <span className="text-[12px] leading-4 text-hp-muted tabular-nums">{formatPKR(task.amount, { compact: true })}</span> : null}
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          {task.counterparty ? <Avatar name={task.counterparty.name} size={16} src={task.counterparty.avatar} /> : null}
          <span className="truncate text-[13px] leading-5 text-hp-muted">{task.detail}</span>
        </span>
      </span>
      <ChevronRightIcon className="mt-2 size-4 text-hp-muted transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </Link>
  );
}

export function PriorityTasks({ now, limit = 4, className }: { now: number; limit?: number; className?: string }) {
  const tasks = usePriorityTasks();
  const [open, setOpen] = useState(false);
  const shown = open ? tasks : tasks.slice(0, limit);
  return (
    <Panel
      action={tasks.length ? <span className="text-[13px] leading-5 text-hp-muted tabular-nums">{tasks.length} open</span> : null}
      bodyClassName="px-2 pb-3 max-tablet:px-2"
      className={className}
      id="tasks"
      title="Priority tasks"
    >
      {tasks.length ? (
        <>
          <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0">
            {shown.map((t, i) => (
              <li className={REVEAL} key={t.id} style={stagger(i, 200, 70)}>
                <TaskRow first={i === 0} now={now} task={t} />
              </li>
            ))}
          </ul>
          <div className="px-1">
            <ShowMore noun="tasks" onToggle={() => setOpen((o) => !o)} open={open} shown={limit} total={tasks.length} />
          </div>
        </>
      ) : (
        <EmptyState body="Nothing needs you right now. New work, quotes and disputes show up here." icon={<CircleCheckIcon />} title="All caught up" />
      )}
    </Panel>
  );
}
