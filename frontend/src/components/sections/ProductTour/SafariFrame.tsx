// A browser window: Safari's toolbar on macOS, Chrome's tab strip + omnibox on Windows
// (switched by cal.com's `win:` variant). Rewritten from cal.com's SafariFrame / ChromeBars.
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CaptionButtons,
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisVerticalIcon,
  LockIcon,
  PanelLeftIcon,
  PlusIcon,
  RotateCwIcon,
  ShareIcon,
  SlidersHorizontalIcon,
  SquareStackIcon,
  StarIcon,
  TrafficLights,
  UserRoundIcon,
  XIcon,
} from "./icons";
import { WINDOW_SIZE } from "./data";

type Tab = { title: string; mark: string; mono?: boolean };

/** A site's favicon: an <img>, or a mask filled with the text colour for monochrome logos. */
export function AppMark({ src, mono = false, className }: { src: string; mono?: boolean; className?: string }) {
  if (mono) {
    return (
      <span
        aria-hidden="true"
        className={cn("inline-block size-4 shrink-0 bg-current [mask:var(--mark)_center/contain_no-repeat]", className)}
        style={{ "--mark": `url(${src})` } as CSSProperties}
      />
    );
  }
  return (
    <img
      alt=""
      aria-hidden="true"
      loading="lazy"
      width="32"
      height="32"
      decoding="async"
      data-nimg="1"
      className={cn("size-4 shrink-0 object-contain", className)}
      style={{ color: "transparent" }}
      src={src}
    />
  );
}

/** Windows (Chrome) tab strip and address bar. */
function ChromeBars({ tab, url }: { tab: Tab; url: string }) {
  return (
    <div className="shrink-0 flex-col hidden win:flex">
      <div className="flex h-[38px] shrink-0 items-end gap-1 ps-4 pe-2 win:ps-2">
        <TrafficLights className="mb-[13px] me-3" />
        <span className="relative flex h-[31px] w-[220px] min-w-0 items-center gap-2 rounded-t-[10px] bg-hp-surface px-3 text-[12px] win:rounded-t-[8px]">
          <AppMark className="size-4 rounded-[3px]" src={tab.mark} />
          <span className="min-w-0 flex-1 truncate">{tab.title}</span>
          <XIcon className="size-3 shrink-0 text-hp-subtle" />
        </span>
        <PlusIcon className="mb-[9px] ms-1 size-4 shrink-0 text-hp-subtle" strokeWidth={1.75} />
        <CaptionButtons className="-me-2 ms-auto self-stretch" />
      </div>
      <div className="flex h-10 shrink-0 items-center gap-3 bg-hp-surface px-3 text-hp-subtle">
        <ArrowLeftIcon className="size-4 shrink-0" strokeWidth={1.75} />
        <ArrowRightIcon className="size-4 shrink-0 opacity-50 @max-[420px]:hidden" strokeWidth={1.75} />
        <RotateCwIcon className="size-3.5 shrink-0 @max-[420px]:hidden" strokeWidth={1.75} />
        <span className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-full bg-hp-tint/[0.06] ps-1 pe-3 text-[12.5px]">
          <span className="grid size-5 shrink-0 place-items-center rounded-full">
            <SlidersHorizontalIcon className="size-3" />
          </span>
          <span className="truncate text-hp-ink">{url}</span>
          <StarIcon className="ms-auto size-3.5 shrink-0 @max-[420px]:hidden" strokeWidth={1.75} />
        </span>
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-hp-tint/[0.08]">
          <UserRoundIcon className="size-3.5" strokeWidth={1.75} />
        </span>
        <EllipsisVerticalIcon className="size-4 shrink-0" strokeWidth={1.75} />
      </div>
    </div>
  );
}

/** macOS Safari toolbar: traffic lights, sidebar, back/forward, address field, share/new tab/tabs. */
function SafariBar({ tab, url }: { tab: Tab; url: string }) {
  return (
    <div className="flex h-[46px] shrink-0 items-center gap-3 px-4 text-hp-subtle win:hidden">
      <TrafficLights className="me-2" />
      <PanelLeftIcon className="size-4 shrink-0 @max-[480px]:hidden" strokeWidth={1.75} />
      <span className="flex items-center gap-2 @max-[420px]:hidden">
        <ChevronLeftIcon className="size-4 shrink-0" />
        <ChevronRightIcon className="size-4 shrink-0 opacity-40" />
      </span>
      <span className="mx-auto flex h-7 min-w-0 max-w-[460px] flex-1 items-center gap-1.5 rounded-[8px] bg-hp-tint/[0.06] px-2.5 text-[12.5px]">
        <AppMark className="size-3.5 rounded-[3px]" mono={tab.mono} src={tab.mark} />
        <span className="flex min-w-0 flex-1 items-center justify-center gap-1">
          <LockIcon className="size-3 shrink-0" />
          <span className="truncate text-hp-ink">{url}</span>
        </span>
        <RotateCwIcon className="size-3 shrink-0 @max-[420px]:hidden" />
      </span>
      <span className="flex items-center gap-3.5 @max-[560px]:hidden">
        <ShareIcon className="size-4 shrink-0" strokeWidth={1.75} />
        <PlusIcon className="size-4 shrink-0" strokeWidth={1.75} />
        <SquareStackIcon className="size-4 shrink-0" strokeWidth={1.75} />
      </span>
    </div>
  );
}

/** A browser window showing `url`, with the page as children. */
export function SafariFrame({ tab, url, children }: { tab: Tab; url: string; children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "hp-window @container flex flex-col overflow-hidden rounded-[12px] win:rounded-[8px] text-left font-os text-[13px] text-hp-ink bg-hp-plate",
        WINDOW_SIZE,
        "shadow-[inset_0_0_0_1px_var(--color-hp-line-2),0_40px_80px_-40px_rgba(0,0,0,0.35)]",
      )}
      data-app-frame="true"
    >
      <ChromeBars tab={tab} url={url} />
      <SafariBar tab={tab} url={url} />
      <div className="relative min-h-0 flex-1 bg-hp-surface shadow-[inset_0_1px_0_var(--color-hp-line-2)]">{children}</div>
    </div>
  );
}
