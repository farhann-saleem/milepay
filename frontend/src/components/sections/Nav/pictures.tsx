// Static illustrations inside the Product menu, in the frames of cal.com's DesktopPicture and
// CompanionNavPicture: MilePay on a Mac (the escrow total in the menu bar, a milestone waiting
// for approval and its step track) and MilePay's milestone list on a phone with a funding
// notification and the tax split. They are decorative and never animate.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Lucide-style icon (24px grid, 2px stroke) for the mini screens. */
function MiniIcon({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("shrink-0", className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

export const LockGlyph = ({ className }: { className?: string }) => (
  <MiniIcon className={className}>
    <rect height="10" rx="3" width="16" x="4" y="10.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </MiniIcon>
);
const CheckGlyph = ({ className }: { className?: string }) => (
  <MiniIcon className={className}>
    <path d="M5 12l5 5 9-10" />
  </MiniIcon>
);
const DotGlyph = ({ className }: { className?: string }) => (
  <MiniIcon className={className}>
    <circle cx="12" cy="12" r="4" />
  </MiniIcon>
);

/** MilePay on a Mac: menu bar with the escrow total, app icon, a milestone to approve and its step track. */
export function DesktopPicture() {
  return (
    <span
      aria-hidden="true"
      className="relative block shrink-0 overflow-hidden rounded-lg bg-hp-plate h-[116px] w-full"
      data-desktop-picture="true"
      data-os="mac"
    >
      <span className="absolute top-0 left-0 block h-[220px] origin-top-left w-[600px] scale-[0.52]">
        <div
          aria-hidden="true"
          className="hp-bar flex h-6 items-center gap-5 px-5 font-os text-[13px] text-hp-ink leading-none shadow-[inset_0_-1px_0_var(--color-hp-line-2)] md:px-7 [&_span]:[text-box:trim-both_cap_alphabetic] bg-hp-surface"
          data-menu-bar="true"
        >
          <span
            aria-hidden="true"
            className="-me-1 inline-block h-[14px] w-3 shrink-0 bg-current [mask:url(/system/apple.svg)_center/contain_no-repeat]"
          />
          <span className="font-bold">MilePay</span>
          <span className="max-sm:hidden">File</span>
          <span className="max-sm:hidden">Edit</span>
          <span className="max-sm:hidden">View</span>
          <span className="max-sm:hidden">Window</span>
          <span className="max-sm:hidden">Help</span>
          <span className="ms-auto flex items-center gap-3.5">
            <span className="-mx-1.5 flex h-[22px] items-center gap-1.5 rounded-[5px] px-1.5" data-tray="true">
              <LockGlyph className="size-[13px]" />
              <span className="whitespace-nowrap tabular-nums">PKR 450,000 in escrow</span>
            </span>
            <svg aria-hidden="true" className="h-[12px] w-[25px] shrink-0 max-sm:hidden" fill="none" viewBox="0 0 25 12">
              <rect height="11" opacity="0.4" rx="3.5" stroke="currentColor" width="21" x="0.5" y="0.5" />
              <rect fill="currentColor" height="8" rx="2" width="18" x="2" y="2" />
              <path d="M23 4v4c.8-.3 1.4-1.1 1.4-2S23.8 4.3 23 4Z" fill="currentColor" opacity="0.4" />
            </svg>
            <svg aria-hidden="true" className="h-[12px] w-[16px] shrink-0" fill="currentColor" viewBox="0 -0.8 16 12">
              <path d="M8 2.2c2.3 0 4.4.9 6 2.4.2.2.5.2.7 0l.9-.9c.2-.2.2-.5 0-.7C13.6 1.1 10.9 0 8 0S2.4 1.1.4 3c-.2.2-.2.5 0 .7l.9.9c.2.2.5.2.7 0C3.6 3.1 5.7 2.2 8 2.2Z" />
              <path d="M8 5.6c1.4 0 2.6.5 3.6 1.3.2.2.5.2.7 0l.9-.9c.2-.2.2-.5 0-.7A7.5 7.5 0 0 0 8 3.4a7.5 7.5 0 0 0-5.2 1.9c-.2.2-.2.5 0 .7l.9.9c.2.2.5.2.7 0 1-.8 2.2-1.3 3.6-1.3Z" />
              <path d="M10.4 8.4c.2-.2.2-.5 0-.7A3.7 3.7 0 0 0 8 6.9c-.9 0-1.7.3-2.4.8-.2.2-.2.5 0 .7l2.1 2.1c.2.2.5.2.7 0l2-2.1Z" />
            </svg>
            <svg aria-hidden="true" className="size-[14px] shrink-0 max-sm:hidden" fill="none" stroke="currentColor" strokeLinecap="round" viewBox="0 0 14 14">
              <circle cx="5.8" cy="5.8" r="4.6" strokeWidth="1.6" />
              <path d="m9.2 9.2 3.8 3.8" strokeWidth="1.9" />
            </svg>
            <span className="whitespace-nowrap tabular-nums max-sm:hidden">Tue 1 Dec 10:00</span>
          </span>
        </div>
        <span className="absolute top-14 left-10 flex w-[72px] flex-col items-center gap-1.5">
          <img
            alt=""
            loading="lazy"
            width="64"
            height="64"
            decoding="async"
            data-nimg="1"
            className="size-16 rounded-[15px] shadow-[0_6px_16px_-8px_rgba(0,0,0,0.45)]"
            src="/milepay/icon.svg"
            style={{ color: "transparent" }}
          />
          <span className="rounded-[4px] px-1 font-medium text-[13px] text-hp-ink">MilePay</span>
        </span>
        <div
          aria-hidden="true"
          className="flex w-full max-w-[380px] items-center gap-3 rounded-[24px] bg-hp-surface p-2.5 ps-3 text-left text-hp-ink shadow-[0_0_0_1px_var(--color-hp-line-2),0_12px_32px_-12px_rgba(0,0,0,0.35)] absolute top-12 right-6"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-hp-plate">
            <LockGlyph className="size-4" />
          </span>
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block truncate font-semibold text-[13.5px]">Final cut, colour, captions</span>
            <span className="block truncate text-[11.5px] text-hp-subtle">Northwind Media · PKR 150,000</span>
          </span>
          <span className="inline-flex h-7 shrink-0 items-center gap-2 rounded-lg bg-hp-ink px-3 font-medium text-[13px] text-hp-on-ink">
            Approve &amp; release
          </span>
        </div>
        <div
          aria-hidden="true"
          className="inline-flex h-9 items-center gap-2.5 rounded-xl bg-hp-surface px-3.5 font-medium text-[13px] text-hp-ink shadow-[0_0_0_1px_var(--color-hp-line-2),0_10px_28px_-10px_rgba(0,0,0,0.35)] absolute bottom-6 left-[30%]"
          data-pill="steps"
        >
          {(["Draft", "Funded", "Submitted", "Approved", "Released"] as const).map((step, i) => (
            <span key={step} className={cn("flex items-center gap-1", i > 2 && "text-hp-subtle")}>
              {i < 2 ? <CheckGlyph className="size-3.5" /> : i === 2 ? <LockGlyph className="size-3.5" /> : <DotGlyph className="size-3.5" />}
              {step}
            </span>
          ))}
        </div>
      </span>
    </span>
  );
}

/** Size variants: "half" in the desktop mega-menu (scales with its container), "sheet" in the mobile menu. */
const companionScale = {
  half: "w-[720px] scale-[0.44] @min-[350px]:scale-[0.48] @min-[380px]:scale-[0.52] @min-[410px]:scale-[0.56] @min-[440px]:scale-[0.6]",
  sheet: "w-[720px] scale-[0.44]",
};

const MILESTONES = [
  { title: "Final cut, colour, captions", amount: "PKR 150,000", state: "Submitted", when: "2 of 2 revisions used", icon: "lock" },
  { title: "Shorts pack", amount: "PKR 50,000", state: "Funded", when: "Locked in escrow", icon: "lock" },
  { title: "Rough cut + script lock", amount: "PKR 100,000", state: "Released", when: "Nov 28", icon: "check" },
] as const;

const TABS = ["Home", "Contracts", "Ledger", "Log", "More"];

/** MilePay's milestone list on an iPhone, with a funding notification and the tax split card. */
export function CompanionNavPicture({ size }: { size: "half" | "sheet" }) {
  return (
    <div
      aria-hidden="true"
      className={cn("@container relative overflow-hidden rounded-lg bg-hp-plate", size === "sheet" ? "h-[116px]" : "h-[132px]")}
      data-companion-picture="true"
    >
      <div className={cn("absolute top-0 h-[264px] left-0 origin-top-left", companionScale[size])}>
        <div
          className="as-phone relative mx-auto w-[340px] max-w-full select-none text-left rounded-[54px] bg-[#1a1a1a] p-[11px] ring-1 ring-black/40 !absolute !mx-0 top-6 shadow-none left-10"
          data-phone="iphone"
        >
          <span className="absolute top-[110px] -left-[2px] h-7 w-[3px] rounded-l bg-[#2a2a2a]" />
          <span className="absolute top-[160px] -left-[2px] h-14 w-[3px] rounded-l bg-[#2a2a2a]" />
          <span className="absolute top-[228px] -left-[2px] h-14 w-[3px] rounded-l bg-[#2a2a2a]" />
          <span className="absolute top-[180px] -right-[2px] h-20 w-[3px] rounded-r bg-[#2a2a2a]" />
          <div className="relative flex h-[660px] flex-col overflow-hidden rounded-[44px] bg-hp-surface" data-phone-screen="true">
            <div className="relative h-14 shrink-0 font-ios text-hp-text">
              <div className="absolute inset-x-0 top-[11px] grid h-[30px] grid-cols-[1fr_100px_1fr] items-center">
                <span className="text-center font-semibold text-[15px] leading-none tracking-[-0.01em] tabular-nums">9:41</span>
                <span className="h-full rounded-full bg-black" />
                <span className="flex items-center justify-center gap-[5px]">
                  <svg aria-hidden="true" className="h-[11px] w-[17px]" fill="currentColor" viewBox="0 0 17 11">
                    <rect height="4" rx="1" width="3" y="7" />
                    <rect height="6" rx="1" width="3" x="4.67" y="5" />
                    <rect height="8.5" rx="1" width="3" x="9.33" y="2.5" />
                    <rect height="11" rx="1" width="3" x="14" />
                  </svg>
                  <svg
                    aria-hidden="true"
                    className="h-[11px] w-[16px]"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="0.8"
                    viewBox="-0.5 -0.5 18 13"
                  >
                    <path d="M8.5 12 5.74 9.24a3.9 3.9 0 0 1 5.52 0Z" />
                    <path d="M4.75 8.25a5.3 5.3 0 0 1 7.5 0l1.98-1.98a8.1 8.1 0 0 0-11.46 0Z" />
                    <path d="M1.78 5.28a9.5 9.5 0 0 1 13.44 0l1.77-1.77a12 12 0 0 0-16.98 0Z" />
                  </svg>
                  <svg aria-hidden="true" className="h-[12px] w-[26px]" viewBox="0 0 26 12">
                    <rect fill="none" height="11" opacity="0.35" rx="3.5" stroke="currentColor" width="22" x="0.5" y="0.5" />
                    <rect fill="currentColor" height="8" rx="2" width="17" x="2" y="2" />
                  </svg>
                </span>
              </div>
            </div>
            <div className="relative flex min-h-0 flex-1 flex-col text-hp-text">
              <div className="mb-[104px] min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_calc(100%-40px),transparent)]">
                <div className="flex shrink-0 items-center justify-between px-4 pt-2 pb-3">
                  <p className="m-0 font-display text-[30px] leading-none">Milestones</p>
                  <span className="font-medium text-[13px] text-hp-subtle">#0042</span>
                </div>
                <ul className="m-0 list-none overflow-hidden p-0">
                  {MILESTONES.map((milestone) => (
                    <li key={milestone.title} className="px-4 py-3 [&+&]:shadow-[inset_0_1px_0_var(--color-hp-hairline)]">
                      <p className="m-0 mb-1.5 text-[13px] tabular-nums">
                        <span className="font-medium">{milestone.amount}</span>
                        <span className="ml-2 text-hp-subtle">{milestone.when}</span>
                      </p>
                      <p className="m-0 mb-1 font-medium text-[17px] leading-5">{milestone.title}</p>
                      <p className="m-0 mt-1.5 flex items-center gap-1.5 font-medium text-[13px] text-hp-ink">
                        {milestone.icon === "lock" ? <LockGlyph className="size-3.5" /> : <CheckGlyph className="size-3.5" />}
                        {milestone.state}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="absolute inset-x-4 bottom-[29px] z-10 flex rounded-full bg-hp-surface p-1.5 shadow-hp-raised">
                {TABS.map((tab, i) => (
                  <span
                    key={tab}
                    className={cn(
                      "flex flex-auto flex-col items-center gap-1 rounded-full px-2.5 py-2 text-[9px] leading-none font-medium",
                      i === 0 ? "bg-hp-tint/[0.07] text-hp-ink" : "text-hp-subtle",
                    )}
                    data-companion-tab="true"
                  >
                    {i === 0 ? <LockGlyph className="size-4" /> : <DotGlyph className="size-4" />}
                    <span className="whitespace-nowrap" data-companion-tab-label="true">
                      {tab}
                    </span>
                  </span>
                ))}
              </div>
            </div>
            <span className="absolute bottom-2 left-1/2 h-[5px] w-[130px] -translate-x-1/2 rounded-full bg-hp-ink" />
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-[22px] bg-hp-surface p-3 text-hp-text shadow-[0_0_0_1px_var(--color-hp-line-2),0_14px_32px_-18px_rgba(0,0,0,0.4)] absolute w-[290px] top-8 left-[410px]">
          <img
            alt=""
            loading="lazy"
            width="64"
            height="64"
            decoding="async"
            data-nimg="1"
            className="size-9 shrink-0 rounded-[9px] shadow-none"
            src="/milepay/icon.svg"
            style={{ color: "transparent" }}
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-[13px]">Milestone funded</span>
              <span className="shrink-0 text-[11px] text-hp-subtle">now</span>
            </span>
            <span className="mt-0.5 block text-pretty text-[13px] leading-[1.35]">
              Northwind Media locked PKR 50,000 for the Shorts pack. You can start.
            </span>
          </span>
        </div>
        <div className="rounded-[22px] bg-hp-surface p-4 text-hp-text shadow-[0_0_0_1px_var(--color-hp-line-2),0_14px_32px_-18px_rgba(0,0,0,0.4)] absolute w-[290px] top-[130px] left-[410px]">
          <p className="m-0 flex items-center gap-1.5 font-semibold text-[13px]">
            <CheckGlyph className="size-3.5" />
            Tax on release · export
          </p>
          <dl className="m-0 mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[13px] tabular-nums">
            <dt className="text-hp-subtle">Milestone</dt>
            <dd className="m-0">PKR 150,000</dd>
            <dt className="text-hp-subtle">PSEB final tax 0.25%</dt>
            <dd className="m-0">PKR 375</dd>
            <dt className="font-medium">You keep</dt>
            <dd className="m-0 font-medium">PKR 149,625</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}
