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

/** Collapsed "✓ Completed 1 step ›" line above the agent's answer. */
function AgentSteps({ count }: { count: number }) {
  return (
    <div className="flex flex-col">
      <span className="inline-flex w-fit items-center gap-1.5 text-muted-foreground text-xs leading-5">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-circle-check size-3.5" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        {"Completed "}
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

/** Bordered list of results under the agent's answer (cal.com's booking rows). */
function ResultList({ rows }: { rows: { title: string; subtitle: string }[] }) {
  return (
    <div className="w-full overflow-hidden rounded-lg shadow-[inset_0_0_0_1px_var(--color-border)]">
      {rows.map((row) => (
        <div key={row.title + row.subtitle} className="flex items-center gap-2 border-border border-t px-2.5 py-2 first:border-t-0">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium text-foreground text-xs">{row.title}</span>
            <span className="truncate text-muted-foreground text-xs tabular-nums">{row.subtitle}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** A small agent chat: title bar with the orb, the freelancer's ask, then the agent's reply 0.9 s later. */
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

/** Chapter 2: the agent sends the client a link to lock the money for the milestone. */
export function LinkChat({ on }: { on: boolean }) {
  return (
    <AgentChat
      ask={"Ask Northwind to lock PKR\u00a0150,000 for milestone 2"}
      face="link"
      on={on}
      reply={
        <>
          <AgentSteps count={1} />
          <AgentText>
            <p>
              {"Done. Northwind Media locked "}
              <strong>{"PKR\u00a0150,000"}</strong>, so you can start. It is paid out when they approve the work.
            </p>
          </AgentText>
        </>
      }
      title="Milestone 2 link"
    />
  );
}

/** Chapter 3: the agent confirms the client approved and the money was paid out. */
export function BookedChat({ on }: { on: boolean }) {
  return (
    <AgentChat
      ask="Did Northwind approve milestone 2?"
      face="booked"
      on={on}
      reply={
        <>
          <AgentSteps count={1} />
          <AgentText>
            <p>
              {"Yes. Sara approved it on "}
              <strong>2 Dec</strong>, and the money reached you the same day.
            </p>
          </AgentText>
          <ResultList rows={[{ title: "Final cut, colour, captions for Northwind Media", subtitle: "PKR 149,625 after PKR 375 tax (0.25% with PSEB)" }]} />
        </>
      }
      title="Milestone 2"
    />
  );
}
