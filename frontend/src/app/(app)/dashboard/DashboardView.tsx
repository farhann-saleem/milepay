"use client";

// /dashboard is role-aware inside OverviewView (unfair.so's layout for both sides). Before
// hydration there is no user yet, so nothing renders and the shell's skeleton shows.
import { OverviewView } from "./OverviewView";

export function DashboardView() {
  return <OverviewView />;
}
