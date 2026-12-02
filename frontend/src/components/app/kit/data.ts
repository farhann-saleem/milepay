"use client";

// Small view selectors for the unfair-style pages (no engine changes).
import { useMilePaySelector } from "@/lib/milepay/hooks";
import { contractsFor, milestonesFor, timelineItem, type TaskKind, type TimelineItem } from "@/lib/milepay/selectors";

/** The newest log entries on the user's milestones (anyone's, the user's own included). */
export function useRecentActivity(limit = 4): TimelineItem[] {
  return useMilePaySelector(
    (s, u) => {
      if (!u) return [];
      const mine = new Set(milestonesFor(s.db, u).map((m) => m.id));
      const out: TimelineItem[] = [];
      for (let i = s.db.ledger.length - 1; i >= 0 && out.length < limit; i--) {
        const e = s.db.ledger[i]!;
        if (mine.has(e.milestone)) out.push(timelineItem(s.db, e, u));
      }
      return out;
    },
    [limit],
  );
}

/** Contracts the user is a party of (declined ones excluded). 0 = a first-time account. */
export function useContractCount(): number {
  return useMilePaySelector((s, u) => contractsFor(s.db, u).length);
}

const DAY = 86_400_000;

/** "14:05" today, "Mon" this week, then "Nov 24". */
export function shortTime(iso: string, now: number): string {
  const t = Date.parse(iso);
  const d = new Date(t);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (t >= today.getTime()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (t >= today.getTime() - 6 * DAY) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The short verb for a task's link or button. */
export const TASK_VERB: Record<TaskKind, string> = {
  submit: "Submit",
  quote: "Quote",
  chase_funding: "View",
  review: "Review",
  fund: "Fund",
  fund_change: "Fund",
  accept: "Accept",
  awaiting_acceptance: "View",
  awaiting_quote: "View",
  dispute_open: "View",
};

/** Tasks that wait on the user (not on the other side). */
export const isActionable = (k: TaskKind) => !["awaiting_acceptance", "awaiting_quote", "dispute_open", "chase_funding"].includes(k);

/** The short verb for a milestone row's next step ("Submit work" → "Submit"). */
export function rowVerb(nextStep: string | null): string | null {
  if (!nextStep) return null;
  if (nextStep.startsWith("Fund")) return "Fund";
  const map: Record<string, string> = { "Submit work": "Submit", Review: "Review", "Quote change": "Quote", "Accept contract": "Accept" };
  return map[nextStep] ?? nextStep.split(" ")[0]!;
}
