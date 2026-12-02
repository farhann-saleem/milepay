"use client";

// Decides what the signed-in state allows on the current path, and redirects otherwise:
//   signed out on a private page        → /signin?next=…
//   onboarding not finished              → /onboarding/<role>
//   onboarding of the other role         → /onboarding/<your role>
//   a page for the other role (/ledger…) → /dashboard
// Public pages (/signin, /signup) render on the server; private pages show a skeleton on the
// server and during hydration, then the real page in the browser (no hydration mismatch).
// Page views must cope with the empty pre-hydration snapshot (user null, empty lists).
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/lib/milepay/hooks";
import { PUBLIC_PATHS, routes } from "@/lib/milepay/routes";
import type { Role, User } from "@/lib/milepay/types";
import { Skeleton } from "../EmptyState";

/** Pages only one side has. */
const ROLE_ONLY: { prefix: string; role: Role }[] = [
  { prefix: "/clients", role: "freelancer" },
  { prefix: "/ledger", role: "freelancer" },
  { prefix: "/freelancers", role: "client" },
  { prefix: "/payments", role: "client" },
];

/** Where `user` should be instead of `path`, or null when the path is fine. */
export function redirectFor(path: string, user: User | null): string | null {
  if (PUBLIC_PATHS.includes(path)) return null;
  if (!user) return routes.signIn(path);
  const onboarding = path.startsWith("/onboarding");
  if (!user.onboarded) return onboarding && path === routes.onboarding(user.role) ? null : routes.onboarding(user.role);
  if (onboarding && path !== routes.onboarding(user.role)) return routes.dashboard;
  const only = ROLE_ONLY.find((r) => path === r.prefix || path.startsWith(r.prefix + "/"));
  if (only && only.role !== user.role) return routes.dashboard;
  return null;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, user } = useSession();
  const isPublic = PUBLIC_PATHS.includes(pathname);
  const target = hydrated ? redirectFor(pathname, user) : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  if (isPublic) return <>{children}</>;
  // The page always renders (Next's instant-navigation validation needs the segment in the
  // tree), but stays hidden behind the skeleton until the browser store is loaded and the user
  // may be here. Before hydration every hook returns the empty server snapshot, so nothing
  // user-specific is in the server HTML either way.
  const ready = hydrated && !target;
  return (
    <>
      {ready ? null : <PageSkeleton />}
      <div className={ready ? "contents" : "hidden"} hidden={!ready}>
        {children}
      </div>
    </>
  );
}

/** Loading state for a private page: a header line, four KPI blocks and two panels. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="grid gap-6" role="status">
      <div className="grid gap-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-4 gap-4 max-desktop:grid-cols-2 max-tablet:grid-cols-1">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton className="h-[124px] rounded-[16px]" key={i} />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4 max-desktop:grid-cols-1">
        <Skeleton className="h-80 rounded-[16px]" />
        <Skeleton className="h-80 rounded-[16px]" />
      </div>
    </div>
  );
}
