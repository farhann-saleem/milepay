"use client";

// Picks the app's frame from the path:
// - /signin, /signup, onboarding (and /architecture signed out): the minimal top bar, as before.
// - every signed-in page: unfair.so's frame, a full-height left sidebar (a top bar with a menu
//   below 1024px) and the page on the grey app background.
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { Skeleton } from "../EmptyState";
import { TopBar } from "../shell/TopBar";
import { NewContractProvider } from "./NewContract";
import { MobileBar, Sidebar } from "./Sidebar";

const SKIP =
  "sr-only z-50 rounded-lg bg-hp-raised px-3 py-2 text-sm text-hp-ink shadow-hp-raised focus:not-sr-only focus:fixed focus:top-3 focus:left-3";

export function isEntryFrame(path: string, signedIn: boolean | null) {
  if (path === "/signin" || path === "/signup" || path.startsWith("/onboarding")) return true;
  // /architecture is public: the sidebar only once we know someone is signed in.
  if (path === routes.architecture) return signedIn !== true;
  return false;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { hydrated, user } = useSession();
  const entry = isEntryFrame(pathname, hydrated ? !!user : null);
  return entry ? <EntryFrame>{children}</EntryFrame> : <SidebarFrame>{children}</SidebarFrame>;
}

/** The minimal frame for sign in, sign up and onboarding (unchanged). */
function EntryFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-hp-page font-sans text-hp-ink antialiased">
      <a className={SKIP} href="#main">
        Skip to content
      </a>
      <TopBar />
      <main className="page-measure flex-1 pt-8 pb-16 outline-none max-tablet:pt-6" id="main" tabIndex={-1}>
        {children}
      </main>
      <footer className="page-measure pb-8 text-[12px] leading-4 text-hp-muted">
        MilePay prototype · demo data. “Funded” means recorded in the escrow ledger; no real money moves.
      </footer>
    </div>
  );
}

const FRAME = "min-h-dvh bg-(--u-page) font-sans text-(--u-ink) antialiased lg:grid lg:grid-cols-[230px_minmax(0,1fr)]";
const MAIN = "min-w-0 px-7 pt-6 pb-12 outline-none max-tablet:px-4 max-tablet:pt-5";

/** unfair.so's frame: sidebar + page. */
function SidebarFrame({ children }: { children: ReactNode }) {
  return (
    <NewContractProvider>
      <div className={FRAME}>
        <a className={SKIP} href="#main">
          Skip to content
        </a>
        <Sidebar />
        <div className="min-w-0">
          <MobileBar />
          <main className={MAIN} id="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="px-7 pb-8 text-[12px] leading-4 text-(--u-muted) max-tablet:px-4">Demo data: “Funded” means recorded in the escrow ledger. No real money moves.</footer>
        </div>
      </div>
    </NewContractProvider>
  );
}

/** Static stand-in while the path is unknown (prerender of dynamic routes). */
export function AppShellFallback() {
  return (
    <div className={FRAME}>
      <aside className="sticky top-0 h-dvh border-r border-(--u-line) px-4 pt-5 max-lg:hidden">
        <img alt="MilePay" className="block h-[22px] w-auto dark:invert" height="22" src="/milepay/logo.svg" width="99" />
      </aside>
      <div className="min-w-0">
        <div className="h-14 border-b border-(--u-line) lg:hidden" />
        <div className={MAIN}>
          <Skeleton className="h-9 w-56" />
        </div>
      </div>
    </div>
  );
}
