"use client";

// Pieces of the app's top bar: logo, connected platforms, notifications and the account menu.
import { Menu } from "@base-ui/react/menu";
import { Popover } from "@base-ui/react/popover";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { PLATFORMS, ROLE_LABEL } from "@/lib/milepay/constants";
import { formatRelative } from "@/lib/milepay/format";
import { useInbox, useNow } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { DEMO_ACCOUNTS } from "@/lib/milepay/seed";

/** The few demo accounts offered in the switch menu (same as /signin), plus the current one. */
const SWITCH_IDS = ["ak", "es", "nm", "cc"];
import { markInboxRead, resetDemo, signInAs, signOut, startProCheckout } from "@/lib/milepay/store";
import type { Platform, User } from "@/lib/milepay/types";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { Dialog, DialogClose } from "../Dialog";
import { BellIcon, ChevronRightIcon, LogOutIcon, PlusIcon, RefreshIcon, SwitchIcon } from "../icons";
import { MENU_ITEM, POPUP } from "../styles";

/** Round icon button used on the right of the bar. */
export const ROUND_BUTTON =
  "relative grid size-9 shrink-0 place-items-center rounded-full text-hp-ink shadow-[inset_0_0_0_1px_var(--color-hp-line-2)] transition-colors duration-150 ease-out hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-popup-open:bg-foreground/6";

/** The MilePay wordmark, drawn the same way as the homepage Nav (inverted in dark mode). */
export function AppLogo({ href = routes.dashboard }: { href?: string }) {
  return (
    <Link
      aria-label="MilePay home"
      className="flex shrink-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      href={href}
    >
      <img alt="MilePay" className="block h-[22px] w-auto dark:invert" decoding="async" height="22" src="/milepay/logo.svg" width="99" />
    </Link>
  );
}

function PlatformDot({ platform }: { platform: Platform }) {
  const info = PLATFORMS[platform];
  return (
    <span
      className="relative grid size-8 place-items-center rounded-full bg-hp-raised shadow-hp-raised ring-2 ring-hp-page transition-transform duration-300 ease-hp"
      title={info.label}
    >
      {info.icon ? (
        <img alt="" className={cn("size-4", (platform === "github" || platform === "x") && "invert dark:invert-0")} height="16" src={info.icon} width="16" />
      ) : (
        <span className="text-[10px] font-semibold text-hp-ink">{info.label.slice(0, 2)}</span>
      )}
    </span>
  );
}

/** LoopAI's connected-platform stack + an add button (importing is on the roadmap). */
export function PlatformStack({ platforms }: { platforms: Platform[] }) {
  const shown = platforms.slice(0, 4);
  return (
    <div className="flex items-center gap-3">
      {shown.length ? (
        <span aria-label={`Where you work: ${shown.map((p) => PLATFORMS[p].label).join(", ")}`} className="group/platforms flex items-center -space-x-2" role="img">
          {shown.map((p) => (
            <PlatformDot key={p} platform={p} />
          ))}
        </span>
      ) : null}
      <Popover.Root>
        <Popover.Trigger aria-label="Connect a platform" className={cn(ROUND_BUTTON, "size-8 text-hp-muted hover:text-hp-ink")}>
          <PlusIcon className="size-4 transition-transform duration-300 ease-hp" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner align="start" className="z-50" sideOffset={8}>
            <Popover.Popup className={cn(POPUP, "w-64 flex-col gap-1 p-4")}>
              <Popover.Title className="m-0 text-[14px] leading-5 font-medium text-hp-ink">Connect a platform</Popover.Title>
              <Popover.Description className="m-0 text-[13px] leading-5 text-hp-muted">
                Importing clients from Upwork, Fiverr, LinkedIn and others is on the roadmap. Nothing is connected in this demo.
              </Popover.Description>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/** Bell with an unread dot; opens the latest notifications. */
export function NotificationsBell() {
  const { items, unread } = useInbox(6);
  const now = useNow();
  return (
    <Popover.Root>
      <Popover.Trigger aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className={ROUND_BUTTON}>
        <BellIcon className="size-4" />
        {unread ? <span aria-hidden="true" className="absolute top-2 right-2 size-2 rounded-full bg-hp-accent ring-2 ring-hp-page" /> : null}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" className="z-50" sideOffset={8}>
          <Popover.Popup className={cn(POPUP, "w-[min(360px,calc(100vw-24px))] flex-col")}>
            <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
              <Popover.Title className="m-0 text-[15px] leading-5 font-medium text-hp-ink">Notifications</Popover.Title>
              {unread ? (
                <button
                  className="rounded-md px-1 text-[13px] leading-5 text-hp-muted transition-colors hover:text-hp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  onClick={markInboxRead}
                  type="button"
                >
                  Mark all read
                </button>
              ) : null}
            </div>
            {items.length ? (
              <ul className="m-0 grid max-h-[360px] list-none overflow-y-auto p-1.5 pt-0">
                {items.map((item) => (
                  <li key={item.id}>
                    <Popover.Close
                      className="flex w-full gap-3 rounded-lg px-2.5 py-2 text-left no-underline transition-colors duration-100 hover:bg-foreground/4 focus-visible:bg-foreground/4 focus-visible:outline-none"
                      render={<Link href={item.href} />}
                    >
                      <Avatar name={item.actor?.name ?? "MilePay"} size={28} src={item.actor?.avatar} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] leading-5 text-hp-ink">
                          {item.unread ? <span className="sr-only">Unread: </span> : null}
                          {item.title}
                        </span>
                        <span className="block truncate text-[12px] leading-4 text-hp-muted">
                          {formatRelative(item.entry.at, now)}
                          {item.detail ? ` · ${item.detail}` : ""}
                        </span>
                      </span>
                      {item.unread ? <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-hp-accent" /> : null}
                    </Popover.Close>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 px-4 pb-4 text-[13px] leading-5 text-hp-muted">Nothing yet. Activity on your contracts shows up here.</p>
            )}
            <div className="border-t border-hp-line p-1.5">
              <Popover.Close className={cn(MENU_ITEM, "justify-center text-[13px]")} render={<Link href={routes.inbox} />}>
                Open inbox
              </Popover.Close>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

const MENU_LABEL = "px-2 pt-2 pb-1 text-[12px] leading-4 font-medium text-hp-muted";

/**
 * Avatar menu: who you are, switch demo account, reset demo data, sign out. `variant="row"` is
 * the sidebar's account row (avatar, name and role) instead of the round avatar.
 */
export function AccountMenu({ user, variant = "avatar" }: { user: User; variant?: "avatar" | "row" }) {
  const router = useRouter();
  const [confirmReset, setConfirmReset] = useState(false);
  const switchTo = async (id: string) => {
    await signOut();
    if ((await signInAs(id)).ok) router.push(routes.dashboard);
  };
  return (
    <>
      <Menu.Root>
        {variant === "row" ? (
          <Menu.Trigger
            aria-label={`Account: ${user.name}, ${ROLE_LABEL[user.role]}`}
            className="flex w-full min-w-0 items-center gap-2.5 rounded-[8px] border border-transparent px-2.5 py-1.5 text-left outline-none transition-colors duration-150 ease-out hover:bg-(--u-hover) focus-visible:ring-2 focus-visible:ring-(--u-blue-ink) data-popup-open:bg-(--u-hover)"
          >
            <Avatar name={user.contact?.name ?? user.name} size={32} src={user.avatar ?? user.contact?.avatar} tone="ink" />
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-[14px] leading-5 font-semibold text-(--u-ink)">{user.name}</span>
              <span className="truncate text-[12px] leading-4 text-(--u-muted)">
                {ROLE_LABEL[user.role]}
                {user.plan === "pro" ? " · Pro" : ""}
                {user.demo ? " · demo" : ""}
              </span>
            </span>
            <ChevronRightIcon className="size-4 shrink-0 -rotate-90 text-(--u-muted)" />
          </Menu.Trigger>
        ) : (
          <Menu.Trigger
            aria-label={`Account: ${user.name}`}
            className="relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Avatar name={user.name} size={36} src={user.avatar} tone="ink" />
            <span aria-hidden="true" className="absolute right-0 bottom-0 size-2.5 rounded-full bg-success ring-2 ring-hp-page" />
          </Menu.Trigger>
        )}
        <Menu.Portal>
          <Menu.Positioner align={variant === "row" ? "start" : "end"} className="z-50" side={variant === "row" ? "top" : "bottom"} sideOffset={8}>
            <Menu.Popup className={cn(POPUP, "w-64 flex-col p-1")}>
              <div className="flex items-center gap-3 px-2 py-2">
                <Avatar name={user.name} size={36} src={user.avatar} tone="ink" />
                <div className="min-w-0">
                  <p className="m-0 truncate text-[14px] leading-5 font-medium text-hp-ink">{user.name}</p>
                  <p className="m-0 truncate text-[12px] leading-4 text-hp-muted">
                    {ROLE_LABEL[user.role]}
                    {user.plan === "pro" ? " · Pro" : ""}
                    {user.demo ? " · demo account" : ""}
                  </p>
                </div>
              </div>
              <Menu.Separator className="mx-2 my-1 h-px bg-hp-line" />
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger className={MENU_ITEM}>
                  <SwitchIcon />
                  <span className="flex-1">Switch demo account</span>
                  <ChevronRightIcon className="opacity-60" />
                </Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner alignOffset={-4} className="z-50" sideOffset={6}>
                    <Menu.Popup className={cn(POPUP, "max-h-[min(480px,var(--available-height))] w-72 flex-col overflow-y-auto p-1")}>
                      {(["freelancer", "client"] as const).map((role) => (
                        <Menu.Group key={role}>
                          <Menu.GroupLabel className={MENU_LABEL}>{role === "freelancer" ? "Freelancers" : "Clients"}</Menu.GroupLabel>
                          {DEMO_ACCOUNTS.filter((a) => a.role === role && (SWITCH_IDS.includes(a.id) || a.id === user.id)).map((a) => (
                            <Menu.Item className={cn(MENU_ITEM, "gap-2.5 py-1.5")} disabled={a.id === user.id} key={a.id} onClick={() => switchTo(a.id)}>
                              <Avatar name={a.name} size={24} src={a.avatar} />
                              <span className="min-w-0 flex-1 truncate">{a.name}</span>
                              {a.id === user.id ? <span className="text-[12px] text-hp-muted">Current</span> : null}
                            </Menu.Item>
                          ))}
                        </Menu.Group>
                      ))}
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
              <Menu.Item
                className={MENU_ITEM}
                disabled={user.plan === "pro"}
                onClick={async () => {
                  const r = await startProCheckout();
                  if (!r.ok) window.alert(r.note || "Checkout failed");
                }}
              >
                <PlusIcon />
                <span className="flex-1">{user.plan === "pro" ? "MilePay Pro · active" : "Upgrade to Pro"}</span>
                {user.plan === "pro" ? null : <span className="text-[12px] text-hp-muted">$9/mo</span>}
              </Menu.Item>
              <Menu.Item className={MENU_ITEM} onClick={() => setConfirmReset(true)}>
                <RefreshIcon />
                Reset demo data
              </Menu.Item>
              <Menu.Separator className="mx-2 my-1 h-px bg-hp-line" />
              <Menu.Item
                className={MENU_ITEM}
                onClick={() => {
                  signOut();
                  router.replace(routes.signIn());
                }}
              >
                <LogOutIcon />
                Sign out
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Dialog
        description="Every contract, milestone and log entry goes back to the starting demo data, in every open tab. Accounts you created are removed."
        footer={
          <>
            <DialogClose>Cancel</DialogClose>
            <Button
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
                router.push(routes.dashboard);
              }}
              tone="dark"
            >
              Reset demo data
            </Button>
          </>
        }
        onOpenChange={setConfirmReset}
        open={confirmReset}
        title="Reset the demo?"
      />
    </>
  );
}
