"use client";

// React hooks over the store. All of them are SSR-safe: on the server and during hydration they
// see an empty, un-hydrated snapshot (no user, no rows), then the browser data on the next render.
import { useMemo, useSyncExternalStore } from "react";
import {
  counterparties,
  counterpartyDetail,
  chainStatus,
  earningsSeries,
  inbox,
  kpis,
  milestoneDetail,
  milestoneRows,
  milestoneTabCounts,
  moneyMovements,
  onboardingDraft,
  priorityTasks,
  requestFeed,
  taxLedger,
  type KpiPeriod,
  type MilestoneFilter,
} from "./selectors";
import { getServerSnapshot, getSnapshot, subscribe, type MilePayState } from "./store";
import type { ClientOnboarding, FreelancerOnboarding, OnboardingDraft, Role, User } from "./types";

/** The whole store snapshot. Re-renders on every change (this tab or another). */
export function useMilePay(): MilePayState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** False on the server and during hydration. Render skeletons until it's true. */
export function useHydrated(): boolean {
  return useMilePay().hydrated;
}

/**
 * Derive data from the snapshot, memoised per snapshot (+ `deps`). The selector gets the
 * snapshot, the signed-in user id (or null) and the snapshot clock.
 */
export function useMilePaySelector<T>(selector: (s: MilePayState, userId: string | null, now: number) => T, deps: unknown[] = []): T {
  const s = useMilePay();
  const userId = s.session?.user ?? null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => selector(s, userId, s.clock), [s, userId, ...deps]);
}

export interface SessionInfo {
  hydrated: boolean;
  /** Signed-in user, or null (also null before hydration). */
  user: User | null;
  role: Role | null;
}

/** The signed-in user and role. */
export function useSession(): SessionInfo {
  const s = useMilePay();
  const user = s.session ? s.db.users[s.session.user] ?? null : null;
  return { hydrated: s.hydrated, user, role: user?.role ?? null };
}

/** Shortcut for useSession().user. */
export function useCurrentUser(): User | null {
  return useSession().user;
}

/** The snapshot clock (ms). Use it as "now" for relative dates so renders stay pure. */
export function useNow(): number {
  return useMilePay().clock;
}

/* ---------------------------------------------------- dashboard selectors */

export const useKpis = (period: KpiPeriod = "rolling") => useMilePaySelector((s, u, now) => kpis(s.db, u, now, period), [period]);

export const useEarningsSeries = (granularity: "day" | "month" = "day", count?: number) =>
  useMilePaySelector((s, u, now) => earningsSeries(s.db, u, now, { granularity, count }), [granularity, count]);

export const useMilestoneRows = (filter: MilestoneFilter = {}) =>
  useMilePaySelector(
    (s, u) => milestoneRows(s.db, u, filter),
    [filter.tab, filter.counterpartyId, filter.contractId, filter.state, filter.search],
  );

export const useMilestoneTabCounts = () => useMilePaySelector((s, u) => milestoneTabCounts(s.db, u));

/** Freelancer → their clients; client → their freelancers. */
export const useCounterparties = () => useMilePaySelector((s, u) => counterparties(s.db, u));

/** A client/freelancer profile (null = not found or not yours). */
export const useCounterparty = (id: string) => useMilePaySelector((s, u) => counterpartyDetail(s.db, u, id), [id]);

export const usePriorityTasks = () => useMilePaySelector((s, u) => priorityTasks(s.db, u));

export const useInbox = (limit?: number) => useMilePaySelector((s, u) => inbox(s.db, u, limit), [limit]);

/** The milestone page's data (null = not found or not yours). */
export const useMilestone = (id: string) => useMilePaySelector((s, u) => milestoneDetail(s.db, u, id), [id]);

export const useTaxLedger = () => useMilePaySelector((s, u) => taxLedger(s.db, u));

export const useMoneyMovements = () => useMilePaySelector((s, u) => moneyMovements(s.db, u));

export const useChain = () => useMilePaySelector((s) => chainStatus(s.db));

export const useRequestFeed = (limit = 20) => useMilePaySelector((s) => requestFeed(s.db, limit), [limit]);

/** The signed-in user's onboarding draft, typed by role. */
export function useOnboardingDraft<R extends Role>(): OnboardingDraft<R extends "freelancer" ? FreelancerOnboarding : ClientOnboarding> | null {
  return useMilePaySelector((s, u) => onboardingDraft(s.db, u)) as OnboardingDraft<
    R extends "freelancer" ? FreelancerOnboarding : ClientOnboarding
  > | null;
}
