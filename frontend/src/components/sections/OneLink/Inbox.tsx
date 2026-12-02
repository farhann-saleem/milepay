import { Face } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { ME, OLDER, THREAD, type Email } from "./data";

type RowProps = { email: Email; slot: number; hidden: boolean; unread: boolean };

/**
 * One inbox row, absolutely positioned at `--slot` rows from the top. Changing the slot slides
 * it down (450 ms); rows past the visible `--rows` fade out; a not-yet-arrived row waits one
 * row above the list, invisible, and slides in when it arrives.
 */
function InboxRow({ email, slot, hidden, unread }: RowProps) {
  return (
    <li
      className={cn(
        "absolute inset-x-0 top-0 grid h-(--row) translate-y-[calc(var(--slot)*var(--row))] grid-cols-[32px_minmax(0,1fr)] items-center gap-3 px-4 text-[13px] leading-[1.3] text-hp-muted opacity-[clamp(0,calc(var(--rows)-var(--slot)),1)] shadow-[inset_0_-1px_0_var(--color-hp-line)] transition-[transform,opacity] duration-[450ms] ease-hp motion-reduce:transition-none",
        hidden && "-translate-y-(--row) opacity-0",
      )}
      style={{ "--slot": slot }}
    >
      {email.from.face ? (
        <Face className="size-8" who={email.from.face} />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-hp-field text-xs leading-none font-semibold text-hp-body"
        >
          {email.from.name[0]}
        </span>
      )}
      <span className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5">
        <span className="flex items-baseline gap-2">
          <b className={cn("min-w-0 flex-1 truncate", unread ? "font-semibold text-hp-ink" : "font-medium text-hp-body")}>
            {email.from.name}
          </b>
          <time className={cn("flex-none text-xs tabular-nums", unread && "font-semibold text-hp-ink")}>{email.sent}</time>
        </span>
        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate">
            <span className={cn(unread ? "font-medium text-hp-ink" : "text-hp-body")}>{email.subject}</span>{" "}
            {email.preview}
          </span>
          {unread && <span aria-hidden="true" className="size-2 flex-none rounded-full bg-hp-ink" />}
        </span>
      </span>
    </li>
  );
}

/**
 * The inbox: the newest `shown` thread emails on top (newest first), the older mail below.
 * Unread = arrived and not sent by me.
 */
export function InboxList({ shown }: { shown: number }) {
  const unreadCount = THREAD.slice(0, shown).filter((email) => email.from !== ME).length;
  return (
    <>
      <header className="flex items-center justify-between border-b border-hp-line px-4 py-3 text-[13px] leading-none">
        <span className="font-semibold">Inbox</span>
        <span className="text-hp-muted tabular-nums">
          {unreadCount}
          {" unread"}
        </span>
      </header>
      <ul className="relative m-0 h-[calc(var(--rows)*var(--row))] list-none p-0">
        {[...THREAD, ...OLDER].map((email, i) => {
          const inThread = i < THREAD.length;
          const slot = inThread ? shown - 1 - i : shown + i - THREAD.length;
          const hidden = inThread && i >= shown;
          return (
            <InboxRow
              key={email.subject}
              email={email}
              hidden={hidden}
              slot={slot}
              unread={inThread && !hidden && email.from !== ME}
            />
          );
        })}
      </ul>
    </>
  );
}
