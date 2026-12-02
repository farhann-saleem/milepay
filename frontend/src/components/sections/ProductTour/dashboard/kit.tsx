"use client";

// Building blocks for the dashboard scene versions: a static, animatable copy of the signed-in
// app's unfair.so look (src/components/app/kit: sidebar, title, KPI strip, next step card,
// Creators-style rows, "Lately, with MilePay" rail), plus the timing helpers every version uses
// (a pausable step timeline, a number tween, a cal.com-style cursor) and `Fit`, which lays the
// page out at a fixed design width and scales it into the browser window like a screenshot.
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Face, type PersonKey } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { useStill } from "@/lib/motion";
import {
  CircleCheckIcon,
  DashedCircleIcon,
  LockIcon,
  UnlockIcon,
  UploadIcon,
  UsersIcon,
} from "@/components/app/icons";
import {
  CheckDot,
  ChevronRight,
  FlagIcon,
  HomeIcon,
  InfoIcon,
  LedgerIcon,
  MailIcon,
  MenuIcon,
  OpenDot,
  SparkMark,
  WalletIcon,
} from "@/components/app/kit/icons";

/* ------------------------------------------------------------------ tokens */

/** The app's --u-* surface tokens (src/app/(app)/app-shell.css), scoped to the scene. */
export const U_VARS =
  "[--u-page:#f4f4f4] [--u-card:#fff] [--u-plate:#f4f4f4] [--u-line:#e8e8e8] [--u-ink:#1a1a1a] [--u-body:#3d3d3d] [--u-muted:#6b6b6b] [--u-active:#fff] [--u-blue:rgb(0_51_255)] [--u-blue-ink:rgb(0_51_255)] [--u-blue-soft:#ebefff] [--u-row-btn:#1a1a1a] [--u-row-btn-ink:#fff] dark:[--u-page:#0f0f0f] dark:[--u-card:#1a1a1a] dark:[--u-plate:#141414] dark:[--u-line:#2a2a2a] dark:[--u-ink:#f2f2f2] dark:[--u-body:#d4d4d4] dark:[--u-muted:#a3a3a3] dark:[--u-active:#1f1f1f] dark:[--u-blue:#2f54ff] dark:[--u-blue-ink:#91a4ff] dark:[--u-blue-soft:rgb(120_145_255/0.16)] dark:[--u-row-btn:#f2f2f2] dark:[--u-row-btn-ink:#111]";

export const CARD = "rounded-[16px] border border-(--u-line) bg-(--u-card) text-(--u-ink)";
export const EYEBROW = "text-[11px] leading-4 font-medium tracking-[0.06em] uppercase text-(--u-muted)";
const BTN =
  "relative inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-[background-color,color,scale,box-shadow] duration-150 ease-hp motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0";
export const BTN_BLUE = `${BTN} h-10 rounded-[10px] px-5 text-[14px] leading-5 bg-(--u-blue) text-white`;
export const BTN_WHITE = `${BTN} h-10 rounded-[10px] border border-(--u-line) px-5 text-[14px] leading-5 bg-(--u-card) text-(--u-ink)`;
const BTN_ROW = `${BTN} h-[30px] min-w-[72px] rounded-[8px] px-3 text-[13px] leading-4 bg-(--u-row-btn) text-(--u-row-btn-ink)`;
const BTN_ROW_QUIET = `${BTN} h-[30px] min-w-[72px] rounded-[8px] border border-(--u-line) px-3 text-[13px] leading-4 bg-(--u-card) text-(--u-ink)`;
/** The "being clicked" look for any fake button. */
export const PRESSED = "scale-[0.95] brightness-90";

/** Content that just changed: fades up 4px on ease-hp. Re-key the element to replay it. */
export const SWAP = "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 ease-hp fill-mode-both motion-reduce:animate-none";

export const EASE_HP = [0.19, 1, 0.22, 1] as const;

/* ------------------------------------------------------------------ fit */

export type Tier = "wide" | "mid" | "narrow";
type Box = { tier: Tier; w: number; h: number; s: number };
const FitCtx = createContext<Box>({ tier: "wide", w: 1220, h: 480, s: 1 });
export const useFit = () => useContext(FitCtx);

/**
 * Lays the page out at a fixed design width and scales it to the window: 1140px in the desktop
 * window (933px), 860px in the tablet one (715px) and at least 400px on phones, so the app keeps
 * its real proportions at every size. Children read the tier with `useFit()`.
 */
export function Fit({ children, wide = 1220, className }: { children: ReactNode; wide?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (!cw || !ch) return;
      const tier: Tier = cw >= 880 ? "wide" : cw >= 600 ? "mid" : "narrow";
      const w = tier === "wide" ? wide : tier === "mid" ? 860 : Math.max(cw, 400);
      const s = cw / w;
      const h = ch / s;
      setBox((prev) => (prev && prev.w === w && Math.abs(prev.s - s) < 1e-4 && Math.abs(prev.h - h) < 0.5 ? prev : { tier, w, h, s }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [wide]);

  return (
    <div className={cn("relative size-full overflow-hidden", className)} ref={ref}>
      <div
        className={cn("absolute top-0 left-0 origin-top-left", !box && "invisible size-full")}
        style={box ? { width: box.w, height: box.h, transform: `scale(${box.s})` } : undefined}
      >
        <FitCtx.Provider value={box ?? { tier: "wide", w: wide, h: 480, s: 1 }}>{children}</FitCtx.Provider>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ timing */

/**
 * Walks through `steps` while `active` and `playing` (on screen), waiting `waits[step]` ms
 * before entering each step. Pauses (does not rewind) while `playing` is false, rewinds when
 * `active` turns off, and calls `onDone` on the last step. Reduced motion: the last step at once.
 */
export function useTimeline<S extends string>(
  steps: readonly S[],
  waits: Partial<Record<S, number>>,
  active: boolean,
  playing: boolean,
  onDone?: () => void,
) {
  const reduced = useStill();
  const [index, setIndex] = useState(0);
  const last = steps.length - 1;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!active) setIndex(0);
  }, [active]);

  useEffect(() => {
    if (!active || !playing || reduced || index >= last) return;
    const next = steps[index + 1]!;
    const timer = window.setTimeout(() => setIndex((i) => Math.min(i + 1, last)), waits[next] ?? 600);
    return () => clearTimeout(timer);
  }, [active, playing, reduced, index, last, steps, waits]);

  const current = reduced ? last : index;
  useEffect(() => {
    if (active && current === last) done.current?.();
  }, [active, current, last]);

  return {
    step: steps[current]!,
    at: (step: S) => current >= steps.indexOf(step),
    is: (step: S) => steps[current] === step,
  };
}
export type Timeline<S extends string> = ReturnType<typeof useTimeline<S>>;

/** Eases a number to `target` (ease-hp, an exponential ease out) whenever it changes. */
export function useTween(target: number, ms = 700) {
  const reduced = useStill();
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) {
      from.current = target;
      return;
    }
    const start = from.current;
    if (start === target) return;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      const v = start + (target - start) * e;
      from.current = v;
      setValue(v);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms, reduced]);
  return reduced ? target : value;
}

export const pkr = (n: number) => `PKR ${Math.round(n).toLocaleString("en-US")}`;

/** A PKR amount that counts to its new value. */
export function Money({ value, ms }: { value: number; ms?: number }) {
  return <>{pkr(useTween(value, ms))}</>;
}
/** A plain count that counts to its new value. */
export function Count({ value, ms }: { value: number; ms?: number }) {
  return <>{Math.round(useTween(value, ms))}</>;
}

/* ------------------------------------------------------------------ geometry + cursor */

/** Centre of `el` relative to `root`, through the offsetParent chain (ignores transforms). */
export function centerWithin(el: HTMLElement, root: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

/** Centre of `[data-anchor=name]` inside `root` once `when` is true (design px). */
export function useAnchor(root: RefObject<HTMLElement | null>, name: string, when: boolean) {
  const { w, h } = useFit();
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = root.current?.querySelector<HTMLElement>(`[data-anchor="${name}"]`);
    if (!when || !el || !root.current) return;
    setPoint(centerWithin(el, root.current));
  }, [root, name, when, w, h]);
  return point;
}

const CURSOR_SPRING = { type: "spring", stiffness: 140, damping: 22 } as const;

/**
 * The fake mouse pointer (same shape and springs as the milestone scene): glides to the element
 * marked `data-cursor={target}`, shrinks while `pressing`, fades out when `target` is null.
 */
export function Cursor({ root, target, pressing = false }: { root: RefObject<HTMLElement | null>; target: string | null; pressing?: boolean }) {
  const reduced = useStill();
  const { w, h } = useFit();
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    if (reduced || !target || !root.current) return;
    const el = root.current.querySelector<HTMLElement>(`[data-cursor="${target}"]`);
    if (!el) return;
    const c = centerWithin(el, root.current);
    setPoint({ x: c.x - 4, y: c.y - 2 });
  }, [root, target, reduced, w, h]);
  if (reduced || !point) return null;
  return (
    <motion.svg
      animate={{ x: point.x, y: point.y, scale: pressing ? 0.86 : 1, opacity: target ? 1 : 0 }}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-30 drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
      height={22}
      initial={false}
      transition={{ x: CURSOR_SPRING, y: CURSOR_SPRING, scale: { duration: 0.1 }, opacity: { duration: 0.2 } }}
      viewBox="0 0 20 22"
      width={20}
    >
      <path d="M2 1.5 17 12l-6.6 1.2L7 19.8z" fill="#111" stroke="#fff" strokeLinejoin="round" strokeWidth="1.5" />
    </motion.svg>
  );
}

/* ------------------------------------------------------------------ reveal */

/** Fades and rises 8px into place once `on`, `i` steps of 60ms after the first. */
export function Reveal({ on, i = 0, children, className, as: Tag = "div" }: { on: boolean; i?: number; children: ReactNode; className?: string; as?: "div" | "section" | "li" }) {
  // Mounted already on (added mid scene): play it as a keyframe, a transition would not run.
  const [onAtMount] = useState(on);
  if (onAtMount && on) {
    return (
      <Tag
        className={cn("animate-in fade-in-0 slide-in-from-bottom-2 duration-500 ease-hp fill-mode-both motion-reduce:animate-none", className)}
        style={{ animationDelay: `${i * 60}ms` }}
      >
        {children}
      </Tag>
    );
  }
  return (
    <Tag
      className={cn(
        "transition-[opacity,translate] duration-500 ease-hp motion-reduce:transition-none",
        on ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        className,
      )}
      style={{ transitionDelay: on ? `${i * 60}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------------ shell */

export type Role = "freelancer" | "client";

const NAV: Record<Role, { label: string; icon: (p: { className?: string }) => ReactNode; count?: boolean }[]> = {
  freelancer: [
    { label: "Overview", icon: HomeIcon },
    { label: "Clients", icon: UsersIcon },
    { label: "Milestones", icon: FlagIcon },
    { label: "Inbox", icon: MailIcon, count: true },
    { label: "Ledger", icon: LedgerIcon },
  ],
  client: [
    { label: "Overview", icon: HomeIcon },
    { label: "Freelancers", icon: UsersIcon },
    { label: "Milestones", icon: FlagIcon },
    { label: "Inbox", icon: MailIcon, count: true },
    { label: "Payments", icon: WalletIcon },
  ],
};

export const ACCOUNTS: Record<Role, { name: string; sub: string; face: PersonKey }> = {
  freelancer: { name: "EditSide Studio", sub: "Freelancer", face: "hamza" },
  client: { name: "Sara Collins", sub: "Northwind Media", face: "sara" },
};

function Logo() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" aria-hidden="true" className="block h-5 w-auto dark:invert" decoding="async" height="20" src="/milepay/logo.svg" width="90" />;
}

/** unfair's left sidebar: wordmark, nav (Overview active), account row at the bottom. */
export function Sidebar({ role, inbox = 0, compact = false }: { role: Role; inbox?: number; compact?: boolean }) {
  const account = ACCOUNTS[role];
  return (
    <div className={cn("flex h-full shrink-0 flex-col border-r border-(--u-line) px-2 pt-5 pb-3", compact ? "w-[60px] items-center" : "w-[184px]")}>
      <div className={cn("flex h-7 items-center", compact ? "justify-center" : "px-2.5")}>
        {compact ? <SparkMark className="size-5 text-(--u-blue-ink)" /> : <Logo />}
      </div>
      <ul className="m-0 mt-5 grid list-none gap-0.5 p-0">
        {NAV[role].map(({ label, icon: Icon, count }, i) => (
          <li
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-[8px] border text-[14px] leading-5 font-medium [&_svg]:size-4 [&_svg]:shrink-0",
              compact ? "w-10 justify-center px-0" : "px-2.5",
              i === 0 ? "border-(--u-line) bg-(--u-active) text-(--u-ink)" : "border-transparent text-(--u-body)",
            )}
            key={label}
          >
            <Icon />
            {!compact && <span className="truncate">{label}</span>}
            {!compact && count && inbox > 0 ? (
              <span className="ml-auto text-[12px] leading-4 font-semibold text-(--u-blue-ink) tabular-nums" key={inbox}>
                <span className={cn("inline-block", SWAP)}>{inbox}</span>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
      <div className={cn("mt-auto flex items-center gap-2.5", compact ? "justify-center" : "px-2")}>
        <Face size={compact ? 28 : 30} who={account.face} />
        {!compact && (
          <span className="grid min-w-0">
            <span className="truncate text-[13px] leading-[18px] font-semibold text-(--u-ink)">{account.name}</span>
            <span className="truncate text-[12px] leading-4 text-(--u-muted)">{account.sub}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** Below 1024px the app shows a top bar with a menu button instead of the sidebar. */
export function MobileBar() {
  return (
    <div className="flex h-14 shrink-0 items-center border-b border-(--u-line) px-4">
      <Logo />
      <span className="ml-auto grid size-9 place-items-center rounded-[8px] border border-(--u-line) bg-(--u-card) text-(--u-ink)">
        <MenuIcon className="size-4" />
      </span>
    </div>
  );
}

/**
 * The whole app page for one role: sidebar (or the phone top bar), the main column and the
 * Lately rail (right column on wide, under the main column below that, like the real app).
 * `root` is the positioning box the cursor and flying amounts use.
 */
export function AppPage({
  role,
  inbox,
  main,
  rail,
  overlay,
  root,
}: {
  role: Role;
  inbox?: number;
  main: ReactNode;
  rail: ReactNode;
  overlay?: ReactNode;
  root: RefObject<HTMLDivElement | null>;
}) {
  const { tier } = useFit();
  return (
    <div className={cn("relative flex size-full overflow-hidden bg-(--u-page) font-sans text-(--u-ink) antialiased", U_VARS, tier === "narrow" && "flex-col")} ref={root}>
      {tier === "narrow" ? <MobileBar /> : <Sidebar inbox={inbox} role={role} />}
      <div className={cn("flex min-w-0 flex-1 gap-7", tier === "wide" ? "px-7 pt-5" : "flex-col gap-7 px-6 pt-5 max-sm:px-4", tier === "narrow" && "px-4 pt-4")}>
        <div className="flex min-w-0 flex-1 flex-col gap-3.5 [&>*]:shrink-0">{main}</div>
        <div className={cn("min-w-0", tier === "wide" ? "w-[260px] shrink-0" : "w-full")}>{rail}</div>
      </div>
      {overlay}
    </div>
  );
}

/* ------------------------------------------------------------------ page pieces */

/** Page title (display font, 32px / 400 / -0.03em) and the blue button on the right. */
export function TitleRow({ title = "Overview", action, on = true }: { title?: string; action?: ReactNode; on?: boolean }) {
  const { tier } = useFit();
  return (
    <Reveal className="flex min-h-10 items-center justify-between gap-4" on={on}>
      <h3 className={cn("m-0 font-display leading-[1.2] font-normal tracking-[-0.03em] text-(--u-ink)", tier === "narrow" ? "text-[26px]" : "text-[30px]")}>{title}</h3>
      {action}
    </Reveal>
  );
}

export type Kpi = { label: string; value: ReactNode; tone?: "ink" | "blue"; flash?: boolean; anchor?: string };

/** One card split into four cells by 1px lines (2 × 2 on phones). */
export function KpiStrip({ items, on = true, i = 1 }: { items: Kpi[]; on?: boolean; i?: number }) {
  const { tier } = useFit();
  const two = tier === "narrow";
  return (
    <Reveal className={cn(CARD, "grid overflow-hidden", two ? "grid-cols-2" : "grid-cols-4")} i={i} on={on}>
      {items.map((k, n) => (
        <div
          className={cn(
            "relative grid min-w-0 content-start gap-1 px-4 pt-3.5 pb-3 transition-colors duration-500 ease-hp",
            n > 0 && !(two && n === 2) && "border-l border-(--u-line)",
            two && n >= 2 && "border-t border-(--u-line)",
            k.flash && "bg-(--u-blue-soft)",
          )}
          data-anchor={k.anchor}
          key={k.label}
        >
          <span className={cn("flex min-w-0 items-center gap-1 leading-[18px] text-(--u-muted)", tier === "wide" ? "text-[13px]" : "text-[12px]")}>
            <span className="truncate">{k.label}</span>
            <InfoIcon className="size-3 shrink-0" />
          </span>
          <span
            className={cn(
              "truncate font-display leading-[30px] font-normal tracking-[-0.02em] tabular-nums",
              tier === "wide" ? "text-[22px]" : "text-[20px]",
              k.tone === "blue" ? "text-(--u-blue-ink)" : "text-(--u-ink)",
            )}
          >
            {k.value}
          </span>
        </div>
      ))}
    </Reveal>
  );
}

/** The compact "next step": blue numbered circle, one title, one line, a blue button. */
export function NextStep({
  title,
  sub,
  count,
  label,
  cursor,
  pressed,
  on = true,
  i = 2,
}: {
  title: string;
  sub: string;
  count?: number;
  label: string;
  cursor?: string;
  pressed?: boolean;
  on?: boolean;
  i?: number;
}) {
  const { tier } = useFit();
  return (
    <Reveal className={cn(CARD, "flex items-center gap-3.5 px-4 py-3")} i={i} on={on}>
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-(--u-blue-soft) text-[13px] leading-none font-semibold text-(--u-blue-ink)">
        1
      </span>
      <div className={cn("min-w-0 flex-1", SWAP)} key={title}>
        <p className="m-0 truncate text-[15px] leading-5 font-semibold text-(--u-ink)">
          {title}
          {count && count > 1 && tier !== "narrow" ? <span className="font-normal text-(--u-muted)"> · 1 of {count}</span> : null}
        </p>
        <p className="m-0 truncate text-[13px] leading-[18px] text-(--u-muted)">{sub}</p>
      </div>
      <span className={cn(BTN_BLUE, tier === "narrow" && "h-9 px-4", pressed && PRESSED)} data-cursor={cursor}>
        <span className={SWAP} key={label}>
          {label}
        </span>
      </span>
    </Reveal>
  );
}

/* ------------------------------------------------------------------ rows */

export type Status = "draft" | "invited" | "funded" | "submitted" | "approved" | "released";

const STATUS: Record<Status, { label: string; Icon: (p: { className?: string; strokeWidth?: number }) => ReactNode; tone: string }> = {
  draft: { label: "Draft", Icon: DashedCircleIcon, tone: "text-(--u-muted)" },
  invited: { label: "Invitation", Icon: DashedCircleIcon, tone: "text-(--u-muted)" },
  funded: { label: "Funded", Icon: LockIcon, tone: "text-info-foreground" },
  submitted: { label: "Submitted", Icon: UploadIcon, tone: "text-hp-accent-ink" },
  approved: { label: "Approved", Icon: CircleCheckIcon, tone: "text-success-foreground" },
  released: { label: "Released", Icon: UnlockIcon, tone: "text-success-foreground" },
};

/** Status as an icon + plain text (no pills). Re-animates when it changes. */
export function StatusText({ status, className }: { status: Status; className?: string }) {
  const { label, Icon, tone } = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] leading-5 font-medium whitespace-nowrap", tone, SWAP, className)} key={status}>
      <Icon className="size-3.5 shrink-0" strokeWidth={2.25} />
      {label}
    </span>
  );
}

export type RowData = {
  id: string;
  /** The other side: company or freelancer name, the line under it, and the face. */
  name: string;
  handle: string;
  face: PersonKey;
  title: string;
  /** "#0042 · Video" */
  meta: string;
  status: Status;
  amount: number;
  /** Dark button when something waits on you; `quiet` for a hairline one. */
  action: string;
  quiet?: boolean;
};

const ROW_COLS: Record<Tier, string> = {
  wide: "grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_100px_100px_96px]",
  mid: "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_100px_100px_96px]",
  narrow: "grid-cols-[minmax(0,1fr)_auto_auto]",
};

/** One Creators-style row: avatar + name + handle, milestone, status, amount, dark button + chevron. */
export function Row({
  row,
  highlight,
  pressed,
  cursor,
  amountAnchor,
  dense,
}: {
  row: RowData;
  highlight?: boolean;
  pressed?: boolean;
  cursor?: string;
  amountAnchor?: string;
  /** The phone layout at any width (split view). */
  dense?: boolean;
}) {
  const { tier: fitTier } = useFit();
  const tier: Tier = dense ? "narrow" : fitTier;
  const narrow = tier === "narrow";
  return (
    <div
      className={cn(
        "grid min-h-[46px] items-center gap-x-3 border-b border-(--u-line) px-4 py-1.5 transition-colors duration-500 ease-hp",
        ROW_COLS[tier],
        highlight && "bg-(--u-blue-soft)",
      )}
    >
      {narrow ? (
        <span className="flex min-w-0 items-center gap-2.5">
          <Face size={28} who={row.face} />
          <span className="grid min-w-0">
            <span className="truncate text-[13px] leading-[18px] font-semibold text-(--u-ink)">{row.title}</span>
            <span className="flex min-w-0 items-center gap-1.5 truncate text-[12px] leading-4 text-(--u-muted)">
              <span className="truncate">{row.name}</span>
              <StatusText className="text-[12px] leading-4" status={row.status} />
            </span>
          </span>
        </span>
      ) : (
        <>
          <span className="flex min-w-0 items-center gap-2.5">
            <Face size={28} who={row.face} />
            <span className="grid min-w-0">
              <span className="truncate text-[13px] leading-[18px] font-semibold text-(--u-ink)">{row.name}</span>
              <span className="truncate text-[12px] leading-4 text-(--u-muted)">{row.handle}</span>
            </span>
          </span>
          <span className="grid min-w-0">
            <span className="truncate text-[13px] leading-[18px] text-(--u-ink)">{row.title}</span>
            <span className="truncate text-[12px] leading-4 text-(--u-muted)">{row.meta}</span>
          </span>
          <span className="min-w-0 overflow-hidden">
            <StatusText status={row.status} />
          </span>
        </>
      )}
      <span className="text-right text-[13px] leading-[18px] font-medium whitespace-nowrap tabular-nums" data-anchor={amountAnchor}>
        {pkr(row.amount)}
      </span>
      <span className="flex items-center justify-end gap-1">
        <span className={cn(row.quiet ? BTN_ROW_QUIET : BTN_ROW, narrow && "min-w-[64px] px-2.5", pressed && PRESSED)} data-cursor={cursor}>
          <span className={SWAP} key={row.action}>
            {row.action}
          </span>
        </span>
        {!narrow && <ChevronRight aria-hidden="true" className="size-4 text-(--u-muted)" />}
      </span>
    </div>
  );
}

/** The table card: uppercase heads, then rows. Rows added later slide open; `children` can add more. */
export function RowTable({
  who,
  rows,
  on = true,
  i = 3,
  render,
  dense,
  after,
}: {
  who: "Client" | "Freelancer";
  rows: RowData[];
  on?: boolean;
  i?: number;
  /** Per-row props (highlight, cursor target...). */
  render?: (row: RowData) => Omit<Parameters<typeof Row>[0], "row">;
  dense?: boolean;
  /** Extra content under a row (an inline review drawer), by row id. */
  after?: (row: RowData) => ReactNode;
}) {
  const { tier: fitTier } = useFit();
  const tier: Tier = dense ? "narrow" : fitTier;
  return (
    <Reveal className={cn(CARD, "overflow-hidden")} i={i} on={on}>
      {tier !== "narrow" && (
        <div className={cn("grid h-9 items-center gap-x-3 border-b border-(--u-line) px-4", ROW_COLS[tier], EYEBROW)}>
          <span>{who}</span>
          <span>Milestone</span>
          <span>Status</span>
          <span className="text-right">Amount</span>
          <span />
        </div>
      )}
      <AnimatePresence initial={false}>
        {rows.map((row) => (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0, transition: { duration: 0.15 } }}
            initial={{ height: 0, opacity: 0 }}
            key={row.id}
            transition={{ duration: 0.6, ease: EASE_HP }}
          >
            <Row dense={dense} row={row} {...render?.(row)} />
            {after?.(row)}
          </motion.div>
        ))}
      </AnimatePresence>
    </Reveal>
  );
}

/* ------------------------------------------------------------------ Lately rail */

export type Recent = { id: string; time: string; title: string; sub: string; face?: PersonKey };
export type Next = { id: string; title: string; sub: string; link: string };

const RAIL_ROW = "grid grid-cols-[46px_18px_minmax(0,1fr)_auto] items-start gap-x-2.5 py-[7px]";

/** "Lately, with MilePay": RECENT · n with blue checks, then NEXT · n with a blue link. New rows slide open. */
export function Lately({ recent, next, on = true, i = 2, max = 4, title = "Lately, with MilePay" }: { recent: Recent[]; next?: Next[]; on?: boolean; i?: number; max?: number; title?: string }) {
  const { tier } = useFit();
  const shown = recent.slice(0, tier === "wide" ? max : Math.min(max, 2));
  return (
    <Reveal className="min-w-0" i={i} on={on}>
      <p className="m-0 flex items-center gap-2 text-[17px] leading-6 font-semibold text-(--u-ink)">
        <SparkMark className="size-[22px] text-(--u-blue-ink)" />
        {title}
      </p>
      <div className={cn("mt-3 pb-2", next && "border-b border-(--u-line)")}>
        <p className={cn(EYEBROW, "m-0 mb-0.5 pl-1")}>
          Recent · <span className={cn("inline-block", SWAP)} key={recent.length}>{recent.length}</span>
        </p>
        <ul className="m-0 list-none p-0">
          <AnimatePresence initial={false}>
            {shown.map((item) => (
              <motion.li
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0, transition: { duration: 0.15 } }}
                initial={{ height: 0, opacity: 0 }}
                key={item.id}
                transition={{ duration: 0.55, ease: EASE_HP }}
              >
                <div className={RAIL_ROW}>
                  <span className="pt-px text-[12px] leading-[18px] text-(--u-muted) tabular-nums">{item.time}</span>
                  <motion.span
                    animate={{ scale: 1 }}
                    className="mt-px block size-[18px]"
                    initial={{ scale: 0.4 }}
                    transition={{ type: "spring", stiffness: 520, damping: 22, delay: 0.12 }}
                  >
                    <CheckDot />
                  </motion.span>
                  <span className="min-w-0">
                    <span className="flex min-w-0 items-start gap-1.5 text-[13px] leading-[18px] text-(--u-ink)">
                      {item.face ? <Face className="mt-px" size={16} who={item.face} /> : null}
                      <span className="line-clamp-2 min-w-0">{item.title}</span>
                    </span>
                    <span className="block truncate text-[12px] leading-4 text-(--u-muted)">{item.sub}</span>
                  </span>
                  <span />
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
      {next && (
      <div className="pt-2">
        <p className={cn(EYEBROW, "m-0 mb-0.5 pl-1")}>Next · {next.length}</p>
        <ul className="m-0 list-none p-0">
          {next.slice(0, tier === "wide" ? 2 : 1).map((item) => (
            <li className={cn(RAIL_ROW, SWAP)} key={item.id}>
              <span />
              <OpenDot className="mt-px" />
              <span className="min-w-0">
                <span className="block truncate text-[13px] leading-[18px] text-(--u-ink)">{item.title}</span>
                <span className="block truncate text-[12px] leading-4 text-(--u-muted)">{item.sub}</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[13px] leading-5 font-semibold text-(--u-blue-ink)">
                {item.link}
                <ChevronRight className="size-3.5" />
              </span>
            </li>
          ))}
        </ul>
      </div>
      )}
    </Reveal>
  );
}

/* ------------------------------------------------------------------ misc */

/** A small toast card at the bottom of the page (money moved, work sent). */
export function Toast({ shown, children, style }: { shown: boolean; children: ReactNode; style?: CSSProperties }) {
  return (
    <motion.div
      animate={shown ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.98 }}
      className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex w-fit max-w-[calc(100%-32px)] items-center gap-3 rounded-[14px] border border-(--u-line) bg-(--u-card) px-4 py-3 text-(--u-ink) shadow-[0_1px_2px_rgb(0_0_0/0.05),0_18px_40px_-18px_rgb(0_0_0/0.35)]"
      initial={false}
      style={style}
      transition={shown ? { type: "spring", stiffness: 380, damping: 32 } : { duration: 0.15, ease: "easeIn" }}
    >
      {children}
    </motion.div>
  );
}

/** An invisible spot the cursor rests on before it moves (bottom right of the page). */
export function CursorRest({ id = "rest", className }: { id?: string; className?: string }) {
  return <span aria-hidden="true" className={cn("pointer-events-none absolute right-[18%] bottom-[12%] size-1", className)} data-cursor={id} />;
}
