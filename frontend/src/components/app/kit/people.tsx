"use client";

// Shared pieces for the people pages (LoopAI's "Manage Clients" look): a stable ring colour per
// person, the short work type, the paid share and the round photo with its progress ring.
import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/milepay/format";
import { useCounterparties } from "@/lib/milepay/hooks";
import type { CounterpartyRow } from "@/lib/milepay/selectors";
import type { User, WorkType } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";

/** Ring colours: each passes 3:1 on the light (#fff) and dark (#1a1a1a) card. */
export const RING_COLORS = ["#8b5cf6", "#d97706", "#db2777", "#3b63ff", "#0d9488", "#16a34a", "#c026d3", "#ea580c"] as const;

/**
 * One colour per person, the same on every page: people are ordered by id and take the
 * palette in turn, so neighbours never share a colour until the palette runs out.
 */
export function usePersonColor(): (id: string) => string {
  const rows = useCounterparties();
  const map = useMemo(() => {
    const m = new Map<string, string>();
    [...rows]
      .map((r) => r.user.id)
      .sort()
      .forEach((id, i) => m.set(id, RING_COLORS[i % RING_COLORS.length]!));
    return m;
  }, [rows]);
  return (id) => map.get(id) ?? RING_COLORS[0];
}

/** Short work type for one line ("Video", "Design"). */
export const SHORT_WORK: Record<WorkType, string> = {
  developer: "Development",
  designer: "Design",
  writer: "Writing",
  video: "Video",
  marketer: "Marketing",
  photographer: "Photography",
};

/** "Sara Collins · Video": the person you deal with and the work. */
export function personLine(user: User, work: WorkType | undefined): string {
  const w = work ? SHORT_WORK[work] : null;
  const contact = user.contact?.name && user.contact.name !== user.name ? user.contact.name : null;
  return [contact ?? user.city ?? null, w].filter(Boolean).join(" · ");
}

/** Released milestones over all milestones with this person. */
export function paidShare(row: Pick<CounterpartyRow, "milestones" | "openMilestones">) {
  const paid = row.milestones - row.openMilestones;
  return { paid, total: row.milestones, share: row.milestones ? paid / row.milestones : 0 };
}

export const paidLabel = (paid: number, total: number) => `${formatNumber(paid)} of ${formatNumber(total)} milestones paid`;

/**
 * The round photo inside a thin progress ring (LoopAI). The ring is the share of milestones
 * paid; its text alternative is `label`.
 */
export function RingAvatar({
  user,
  share,
  color,
  size = 88,
  stroke = 3,
  label,
  className,
}: {
  user: User;
  /** 0..1 */
  share: number;
  color: string;
  /** Outer size in pixels (ring included). */
  size?: number;
  stroke?: number;
  label: string;
  className?: string;
}) {
  const gap = Math.max(3, Math.round(size * 0.04));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const s = Math.min(1, Math.max(0, share));
  const photo = size - 2 * (stroke + gap);
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center", className)} style={{ width: size, height: size }}>
      <svg aria-label={label} className="absolute inset-0 -rotate-90" height={size} role="img" viewBox={`0 0 ${size} ${size}`} width={size}>
        <title>{label}</title>
        <circle cx={size / 2} cy={size / 2} fill="none" r={r} stroke="var(--u-line)" strokeWidth={stroke} />
        {s > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={r}
            stroke={color}
            strokeDasharray={`${c * s} ${c}`}
            strokeLinecap={s >= 1 ? "butt" : "round"}
            strokeWidth={stroke}
          />
        ) : null}
      </svg>
      <Avatar name={user.contact?.name ?? user.name} size={photo} src={user.avatar ?? user.contact?.avatar} />
    </span>
  );
}
