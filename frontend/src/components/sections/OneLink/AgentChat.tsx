import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ChatOrb } from "./ParticleOrb";

/**
 * One chat turn. Hidden turns are faded and blurred; when shown they fade in (200 ms),
 * after `delay` seconds.
 */
function Turn({ shown = true, delay = 0, children }: { shown?: boolean; delay?: number; children: ReactNode }) {
  return (
    <div
      aria-hidden={!shown || undefined}
      className={cn(
        "flex min-w-0 flex-col gap-2 transition-[opacity,filter] duration-200 ease-out motion-reduce:transition-none",
        shown ? "opacity-100 blur-none" : "opacity-0 blur-[2px]",
      )}
      style={shown && delay ? { transitionDelay: `${delay}s` } : undefined}
    >
      {children}
    </div>
  );
}

function UserMessage({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 ms-auto w-fit max-w-[85%] text-pretty rounded-lg bg-muted px-3 py-2 text-sm leading-6">{children}</p>
  );
}

/** Collapsed "✓ Server checked 1 step ›" line above MilePay's update. */
function AgentSteps({ count }: { count: number }) {
  return (
    <div className="flex flex-col">
      <span className="inline-flex w-fit items-center gap-1.5 text-muted-foreground text-xs leading-5">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-circle-check size-3.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        {"Server checked "}
        {count} {count === 1 ? "step" : "steps"}
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-right size-3.5" aria-hidden="true">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </span>
    </div>
  );
}

function AgentText({ children }: { children: ReactNode }) {
  return (
    <div className="text-pretty text-foreground text-sm leading-6 [&_p]:m-0 [&_strong]:font-semibold [&_ul]:m-0 [&_ul]:mt-1.5 [&_ul]:list-none [&_ul]:p-0 [&_li]:relative [&_li]:mb-1 [&_li]:ps-5 [&_li]:before:absolute [&_li]:before:start-0 [&_li]:before:min-w-4 [&_li]:before:text-center [&_li]:before:text-muted-foreground [&_li]:before:content-['•']">
      {children}
    </div>
  );
}

const LOCK = (
  <>
    <rect height="11" rx="2" width="16" x="4" y="11" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </>
);
const CHECK = <path d="M20 6 9 17l-5-5" />;

/**
 * The MilePay milestone card that replaces the whole thread: an icon tile (lock while funded,
 * check once released), the state and amount, and one line of detail.
 */
function MilestoneCard({ icon, title, subtitle, released }: { icon: ReactNode; title: string; subtitle: string; released?: boolean }) {
  return (
    <div className="flex w-full items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--color-border)]">
      <span
        aria-hidden="true"
        className={cn(
          "grid size-8 flex-none place-items-center rounded-md bg-hp-field",
          released ? "text-hp-accent" : "text-hp-ink",
        )}
      >
        <svg className="size-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
          {icon}
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold text-foreground text-sm tabular-nums">{title}</span>
        <span className="truncate text-muted-foreground text-xs tabular-nums">{subtitle}</span>
      </span>
    </div>
  );
}

/**
 * A small milestone thread (cal.com's agent chat): title bar with the orb, the contractor's
 * message, then MilePay's update 0.9 s later.
 */
function AgentChat({ face, title, ask, reply, on }: { face: string; title: string; ask: string; reply: ReactNode; on: boolean }) {
  return (
    <div className="text-left" data-agent-face={face}>
      <div className="flex items-center gap-1.5 border-hp-line border-b px-4 py-2.5">
        <ChatOrb size={18} />
        <span className="truncate font-semibold text-[13px]">{title}</span>
      </div>
      <div className="flex flex-col gap-4 p-4 max-tablet:gap-3 max-tablet:p-3">
        <Turn shown={on}>
          <UserMessage>{ask}</UserMessage>
        </Turn>
        <Turn delay={0.9} shown={on}>
          {reply}
        </Turn>
      </div>
    </div>
  );
}

const TITLE = "Milestone 2 · Final cut, colour, captions";

/** Chapter 2: the client funds the milestone, so the money is locked before work starts. */
export function LinkChat({ on }: { on: boolean }) {
  return (
    <AgentChat
      ask="Sent Milestone 2 to Northwind Media to fund before I start."
      face="link"
      on={on}
      reply={
        <>
          <AgentSteps count={1} />
          <AgentText>
            <p>
              {"Northwind Media funded it. The money is "}
              <strong>locked in escrow</strong> and released when they approve the work.
            </p>
          </AgentText>
          <MilestoneCard icon={LOCK} subtitle="Northwind Media · released on approval" title="Funded · PKR 150,000" />
        </>
      }
      title={TITLE}
    />
  );
}

/** Chapter 3: the client approves and the money is released, with the tax worked out. */
export function BookedChat({ on }: { on: boolean }) {
  return (
    <AgentChat
      ask="Submitted the final cut for review."
      face="booked"
      on={on}
      reply={
        <>
          <AgentSteps count={2} />
          <AgentText>
            <p>
              {"Northwind approved it, so the money was "}
              <strong>released automatically</strong>.
            </p>
          </AgentText>
          <MilestoneCard
            icon={CHECK}
            released
            subtitle="PSEB export tax 0.25%: PKR 375 · you keep PKR 149,625"
            title="Released · PKR 150,000"
          />
        </>
      }
      title={TITLE}
    />
  );
}
