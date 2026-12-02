// The "Ask MilePay" panel (answers from the FAQ) that pops up in the desktop's bottom-right corner (desktop widths
// only). Its turns appear one by one: draft in the composer → question → working → answer.
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  ArrowUpIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  Maximize2Icon,
  MinusIcon,
  PanelRightIcon,
  XIcon,
} from "./icons";
import { HIDDEN, SHOWN, type Exchange } from "./data";
import { ChatOrb } from "./Orbs";

/** One chat turn; fades and un-blurs in when shown. */
function Turn({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div
      aria-hidden={!shown || undefined}
      className={cn(
        "flex min-w-0 flex-col gap-2 transition-[opacity,filter] duration-200 ease-out motion-reduce:transition-none",
        shown ? "opacity-100 blur-none" : "opacity-0 blur-[2px]",
      )}
    >
      {children}
    </div>
  );
}

/** Tool-use line: the current step while working, "Completed N steps" when done. */
function AgentSteps({ exchange, working }: { exchange: Exchange; working: boolean }) {
  const [StepIcon, label] = exchange.step;
  const line = "inline-flex w-fit items-center gap-1.5 text-muted-foreground text-xs leading-5";
  if (working) {
    return (
      <span className={line}>
        <StepIcon className="size-3.5" />
        {label}
      </span>
    );
  }
  return (
    <div className="flex flex-col">
      <span className={line}>
        <CircleCheckIcon className="size-3.5" />
        Completed {exchange.steps} {exchange.steps === 1 ? "step" : "steps"}
        <ChevronRightIcon className="size-3.5" />
      </span>
    </div>
  );
}

/** Message box; holds the typed question until it is sent. */
function Composer({ draft }: { draft?: string }) {
  return (
    <div className="shrink-0 px-3 pb-3">
      <div className="flex min-h-[76px] flex-col justify-between rounded-lg border border-border bg-background p-1.5 ps-2.5">
        <span className={cn("line-clamp-2 pt-0.5 text-sm", draft ? "text-foreground" : "text-muted-foreground")}>
          {draft ?? "Ask anything..."}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "grid size-7 place-items-center self-end rounded-full",
            draft ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          <ArrowUpIcon className="size-4" />
        </span>
      </div>
    </div>
  );
}

const WINDOW_BUTTONS = [PanelRightIcon, Maximize2Icon, MinusIcon, XIcon];

/** The assistant panel at `turn` (0 draft, 1 asked, 2 working, 3 answered). */
function RunningExchange({ name, exchange, turn }: { name: string; exchange: Exchange; turn: number }) {
  const answered = turn >= 3;
  const [before, bold, after] = exchange.answer;
  return (
    <div
      className="flex min-h-0 flex-col overflow-hidden bg-popover text-left text-foreground rounded-xl border border-border shadow-[0_12px_32px_-12px_rgb(0_0_0/0.12)]"
      data-agent-panel="true"
      data-agent-run={answered ? "answered" : "playing"}
      data-hero-agent={name}
    >
      <div className="flex shrink-0 items-center gap-2 px-3 py-2">
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          <ChatOrb size={18} />
          <span className="min-w-0 truncate font-semibold text-sm">{exchange.title}</span>
        </span>
        <span aria-hidden="true" className="flex items-center text-muted-foreground">
          {WINDOW_BUTTONS.map((Glyph, i) => (
            <span key={i} className="grid size-6 place-items-center">
              <Glyph className="size-3.5" />
            </span>
          ))}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col justify-end px-4 pt-2 gap-4 pb-3">
          <Turn shown={turn >= 1}>
            <p className="m-0 ms-auto w-fit max-w-[85%] text-pretty rounded-lg bg-muted px-3 py-2 text-sm leading-6">
              {exchange.ask}
            </p>
          </Turn>
          <div className="flex flex-col gap-2">
            <Turn shown={turn >= 2}>
              <AgentSteps exchange={exchange} working={!answered} />
            </Turn>
            <Turn shown={answered}>
              <div className="text-pretty text-foreground text-sm leading-6 [&_p]:m-0 [&_strong]:font-semibold [&_ul]:m-0 [&_ul]:mt-1.5 [&_ul]:list-none [&_ul]:p-0 [&_li]:relative [&_li]:mb-1 [&_li]:ps-5 [&_li]:before:absolute [&_li]:before:start-0 [&_li]:before:min-w-4 [&_li]:before:text-center [&_li]:before:text-muted-foreground [&_li]:before:content-['•']">
                <p>
                  {before}
                  <strong>{bold}</strong>
                  {after}
                </p>
              </div>
            </Turn>
          </div>
        </div>
      </div>
      <Composer draft={turn >= 1 ? undefined : exchange.ask} />
    </div>
  );
}

/** Corner slot for one scene's assistant; cross-fades in while that scene is showing. */
export function DeskAgent({
  scene,
  name,
  exchange,
  turn,
  shown,
}: {
  scene: string;
  name: string;
  exchange: Exchange;
  turn: number;
  shown: boolean;
}) {
  return (
    <div
      aria-hidden={!shown}
      className={cn(
        "absolute end-6 bottom-6 z-20 h-[336px] w-[300px] max-desktop:hidden [&>*]:h-full",
        shown ? SHOWN : HIDDEN,
      )}
      data-desk-agent={scene}
      inert={!shown}
    >
      <RunningExchange exchange={exchange} name={name} turn={turn} />
    </div>
  );
}
