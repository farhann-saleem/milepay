// The six little demos that play inside the feature cards. Each one gets the card's current step
// (`step`) and `at(name)`, which is true once the demo has reached that step. Every demo shows who
// is involved: Sara (the client) and Hamza (the freelancer).
import { Face, TeamStack } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { cast, history, lockFlow, milestone, revisions, scope } from "./data";
import { Chevron, Glyph, icon, in320, in420, out } from "./parts";

export type DemoProps = { step: string; at: (step: string) => boolean };

const linkButton = "relative grid size-[30px] place-items-center text-hp-subtle [&>svg]:[grid-area:1/1]";
const divider = "shadow-[-1px_0_0_var(--color-hp-line)]";

/** Round icon tile (used for MilePay itself, next to the people's photos). */
function Mark({ d, className }: { d: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-8 flex-none place-items-center rounded-full bg-hp-field text-hp-ink", className)}
    >
      <Glyph d={d} />
    </span>
  );
}

/** One stop of the lock card's flow: a face (or the MilePay lock), a name and a role. */
function FlowNode({
  lead,
  name,
  role,
  className,
  textClassName,
  style,
}: {
  lead: React.ReactNode;
  name: string;
  role: React.ReactNode;
  className?: string;
  textClassName?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)} style={style}>
      {lead}
      <span className={cn("grid min-w-0 gap-1 leading-none", textClassName)}>
        <b className="text-[13px] font-semibold text-hp-text">{name}</b>
        <span className="grid text-xs font-normal whitespace-nowrap text-hp-subtle [&>span]:[grid-area:1/1]">{role}</span>
      </span>
    </span>
  );
}

/**
 * Money is locked first: Sara funds the milestone, a toast confirms, then the flow Sara → MilePay →
 * Hamza rises in and the lines fill once the money is held.
 */
export function EscrowRow({ step, at }: DemoProps) {
  const resting = step === "rest";
  const locked = at("copied");
  const opened = at("opened");
  const picked = at("picked");
  const shown = cn("translate-y-0 opacity-100", in420);
  const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;
  const riseClass = cn(
    out,
    "translate-y-2 opacity-0",
    resting && shown,
    opened && cn(shown, "[transition-delay:calc(40ms+var(--i)*40ms)]"),
  );
  const line = (i: number) => (
    <span className={cn(riseClass, "relative h-px min-w-3 flex-1 bg-hp-line-2")} style={rise(i)}>
      <i
        className={cn(
          "absolute inset-0 origin-left scale-x-0 bg-hp-ink transition-transform motion-reduce:transition-none duration-150 ease-in",
          picked && "scale-x-100 duration-300 ease-out",
        )}
      />
    </span>
  );
  return (
    <div className="@container w-[min(100%-48px,540px)] max-tablet:w-[calc(100%-24px)]">
      <div className="flex items-center gap-4 rounded-[14px] bg-hp-raised px-4 py-3.5 shadow-hp-raised max-tablet:gap-3 max-tablet:p-3">
        <Face size={32} who={cast.client} />
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm leading-5 font-semibold text-hp-text">
            Sara funds {milestone.title}
            <span className="max-tablet:hidden"> · {milestone.part}</span>
          </p>
          <span className="mt-1.5 inline-flex items-center gap-1 py-0.5 text-xs leading-4 font-medium text-hp-body">
            <Glyph d={icon.lock} />
            {milestone.amount}
          </span>
        </div>
        <span className="relative h-[18px] w-[30px] shrink-0 rounded-full bg-hp-ink after:absolute after:top-0.5 after:right-0.5 after:size-3.5 after:rounded-full after:bg-hp-on-ink after:content-[''] max-tablet:hidden" />
        <div className="flex shrink-0 rounded-lg shadow-[inset_0_0_0_1px_var(--color-hp-line)]">
          <span className={cn(linkButton, "max-tablet:hidden")}>
            <Glyph d={icon.external} />
          </span>
          {/* The lock button: pressed, then its icon swaps to a check and a "Locked in MilePay" toast shows. */}
          <span
            className={cn(
              linkButton,
              divider,
              "transition-colors duration-100 ease-out max-tablet:shadow-none",
              step === "press" && "bg-hp-field text-hp-ink",
            )}
          >
            <Glyph className={cn(out, locked && "scale-[0.6] opacity-0")} d={icon.lock} />
            <Glyph
              className={cn(out, "scale-[0.6] text-hp-ink opacity-0", locked && cn("scale-100 opacity-100", in320))}
              d={icon.check}
            />
            <span
              className={cn(
                out,
                "absolute right-0 bottom-[calc(100%+8px)] flex translate-y-1 items-center gap-1 text-xs leading-none font-semibold whitespace-nowrap text-hp-ink opacity-0 before:size-1.5 before:rounded-full before:bg-hp-accent before:content-['']",
                locked && !opened && cn("translate-y-0 opacity-100", in320),
              )}
            >
              Locked in MilePay
            </span>
          </span>
          <span className={cn(linkButton, divider, "max-tablet:hidden")}>
            <Glyph d={icon.more} />
          </span>
        </div>
      </div>
      {/* Who holds the money: Sara pays in, MilePay holds it, Hamza can start. Rises in after the lock. */}
      <div className="mt-4 flex items-center gap-2.5 px-1 @max-[420px]:gap-2">
        <FlowNode
          className={riseClass}
          lead={<Face size={28} who={cast.client} />}
          style={rise(0)}
          name={lockFlow.client.name}
          role={<span>{lockFlow.client.role}</span>}
        />
        {line(1)}
        <FlowNode
          className={riseClass}
          style={rise(2)}
          lead={<Mark className={cn("size-7 transition-colors ease-hp duration-200", picked && "bg-hp-ink text-hp-on-ink")} d={icon.lock} />}
          name={lockFlow.hold.name}
          role={<span>{lockFlow.hold.role}</span>}
          textClassName="@max-[420px]:hidden"
        />
        {line(3)}
        <FlowNode
          className={riseClass}
          lead={<Face size={28} who={cast.freelancer} />}
          style={rise(4)}
          name={lockFlow.freelancer.name}
          role={
            <>
              <span className={cn(out, picked && "opacity-0")}>{lockFlow.freelancer.role}</span>
              <span className={cn(out, "font-medium text-hp-ink opacity-0", picked && cn("opacity-100", in320))}>
                {lockFlow.freelancer.ready}
              </span>
            </>
          }
        />
      </div>
    </div>
  );
}

/** Extra work: Sara's request, the "Is this new work?" menu opens, "New work" is picked, then a paid job appears. */
export function ScopeCheck({ at }: DemoProps) {
  const routed = at("routed");
  const answer = scope.answers[2];
  return (
    <div className="grid w-[min(100%-40px,280px)]">
      <div className="relative z-1 rounded-[14px] bg-hp-raised p-3.5 shadow-hp-raised">
        <p className="mt-0 mb-2 text-[13px] leading-[1.35] font-medium text-balance text-hp-text">
          <span className="mb-1 flex items-center gap-1.5 text-xs font-normal text-hp-subtle">
            <Face size={18} who={cast.client} />
            Sara asks
          </span>
          {scope.note}
        </p>
        <div className="relative flex h-[34px] items-center justify-between rounded-lg px-2.5 text-[13px] leading-none font-normal text-hp-subtle shadow-[inset_0_0_0_1px_var(--color-hp-line)]">
          <span className={cn(out, routed && "opacity-0")}>{scope.question}</span>
          <span
            className={cn(
              out,
              "absolute left-2.5 font-medium text-hp-text opacity-0",
              routed && cn("opacity-100", in320),
            )}
          >
            {answer}
          </span>
          <Chevron dir="down" size={8} />
        </div>
        <ul
          className={cn(
            out,
            "absolute top-[calc(100%-8px)] right-3.5 left-3.5 m-0 origin-top -translate-y-1 scale-[0.98] list-none rounded-[10px] bg-hp-raised p-1 opacity-0 shadow-hp-raised",
            at("open") && !routed && cn("translate-y-0 scale-100 opacity-100", in320),
          )}
        >
          {scope.answers.map((option) => (
            <li
              className={cn(
                "relative px-2 py-[7px] text-[13px] leading-none font-normal text-hp-text before:absolute before:inset-0 before:rounded-md before:bg-hp-field before:opacity-0 before:transition-opacity before:duration-100 before:ease-out before:content-[''] [&>span]:relative",
                option === answer && at("choose") && "before:opacity-100",
              )}
              key={option}
            >
              <span>{option}</span>
            </li>
          ))}
        </ul>
      </div>
      <i
        className={cn(
          "h-[22px] w-px origin-top scale-y-0 justify-self-center bg-hp-ink transition-transform motion-reduce:transition-none duration-150 ease-in",
          routed && "scale-y-100 duration-[240ms] ease-out",
        )}
      />
      <div className="relative h-14">
        <span
          className={cn(
            out,
            "absolute inset-0 grid place-items-center rounded-xl text-[13px] leading-none font-medium text-hp-muted shadow-[inset_0_0_0_1px_rgba(17,17,17,0.08)] dark:shadow-[inset_0_0_0_1px_var(--color-hp-hairline)]",
            routed && "opacity-0",
          )}
        >
          Checked against what was agreed
        </span>
        <div
          className={cn(
            out,
            "absolute inset-0 flex translate-y-1.5 items-center gap-2.5 rounded-xl bg-hp-raised px-3 opacity-0 shadow-hp-raised",
            routed && cn("translate-y-0 opacity-100 delay-[160ms]", in420),
          )}
        >
          <Face size={32} who={cast.freelancer} />
          <p className="m-0 grid min-w-0 gap-0.5 text-[13px] leading-[1.2] font-semibold text-hp-text">
            <b className="truncate">{scope.to}</b>
            <span className="truncate text-xs font-normal text-hp-subtle">{scope.price}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

/** Revisions: "Sara asks for edits" lands on round 1, the ring passes to round 2, then to the paid round 3. */
export function RevisionMeter({ step, at }: DemoProps) {
  const turn = at("passThird") ? 2 : at("passSecond") ? 1 : 0;
  const notes = [at("passSecond") ? "Used" : "Free", at("passThird") ? "Used · 2 of 2" : "Free", "Paid extra"];
  return (
    <div className="pt-9" style={{ "--turn": turn } as React.CSSProperties}>
      <div className="relative flex">
        <span
          className={cn(
            out,
            "absolute bottom-[calc(100%+10px)] left-12 flex translate-x-[calc(var(--turn)*96px-50%)] -translate-y-2 items-center gap-1.5 text-xs leading-none font-semibold whitespace-nowrap text-hp-ink opacity-0",
            (step === "toFirst" || step === "toSecond") && cn("translate-y-0 opacity-100", in420),
          )}
        >
          <Face size={16} who={cast.client} />
          Sara asks for edits
        </span>
        <i className="absolute -top-[5px] left-[11px] size-[74px] translate-x-[calc(var(--turn)*96px)] rounded-full bg-hp-tint/8 transition-transform motion-reduce:transition-none duration-[520ms] ease-hp after:absolute after:right-1 after:bottom-1 after:size-3 after:rounded-full after:bg-hp-accent after:shadow-[0_0_0_2.5px_var(--color-hp-plate)] after:content-['']" />
        {revisions.map((rev, i) => (
          <div className="relative grid w-24 justify-items-center gap-0.5" key={rev.label}>
            <span
              aria-hidden="true"
              className="mb-2 grid size-16 place-items-center rounded-full bg-hp-field font-display text-[26px] leading-none text-hp-ink"
            >
              {i === 2 ? <Glyph className="size-6" d={icon.lock} /> : rev.mark}
            </span>
            <b className="text-[13px] leading-[1.3] font-semibold text-hp-text">{rev.label}</b>
            {/* Keyed by the note so the swap animation replays when it changes. */}
            <span
              className="animate-hp-swap text-xs leading-[1.3] font-normal whitespace-nowrap text-hp-subtle tabular-nums motion-reduce:animate-none"
              key={notes[i]}
            >
              {notes[i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowStep({
  glyph,
  lead,
  title,
  lit,
  pressed = false,
  badge,
  children,
}: {
  glyph?: string;
  /** Shown instead of the icon square (the two people). */
  lead?: React.ReactNode;
  title: string;
  lit: boolean;
  pressed?: boolean;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative z-1 rounded-[14px] bg-hp-raised text-left shadow-hp-raised" data-workflow-step>
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        {lead ??
          (glyph && (
            <span
              className={cn(
                "relative grid size-7 shrink-0 place-items-center rounded-[8px] bg-hp-tint/[0.06] text-hp-subtle transition-transform motion-reduce:transition-none duration-100 ease-out",
                pressed && "scale-90",
              )}
              data-workflow-icon
            >
              <Glyph d={glyph} />
              <span
                className={cn(
                  "absolute inset-0 grid place-items-center rounded-[8px] bg-hp-ink text-hp-on-ink opacity-0 transition-opacity duration-150 ease-in",
                  lit && cn("opacity-100", in420),
                )}
              >
                <Glyph d={glyph} />
              </span>
            </span>
          ))}
        <b className="min-w-0 flex-1 text-[13px] leading-[1.3] font-medium text-hp-text">{title}</b>
        {badge}
      </div>
      {children && (
        <div className="px-3 py-2.5 text-[13px] leading-[1.4] text-pretty text-hp-subtle shadow-[inset_0_1px_0_var(--color-hp-hairline)]">
          {children}
        </div>
      )}
    </div>
  );
}

function FlowLine({ drawn }: { drawn: boolean }) {
  return (
    <span className="relative mx-auto block h-5 w-px bg-hp-line-2" data-workflow-line>
      <i
        className={cn(
          "absolute inset-0 origin-top scale-y-0 bg-hp-ink transition-transform motion-reduce:transition-none duration-150 ease-in",
          drawn && "scale-y-100 duration-[480ms] ease-out",
        )}
      />
    </span>
  );
}

/** Fair if anyone disagrees: Sara and Hamza disagree, the line redraws, the lock lights up and "Frozen" appears. */
export function DisputeFreeze({ step, at }: DemoProps) {
  const resting = step === "rest";
  const drawn = resting || at("wait");
  const frozen = resting || at("sent");
  const frozenNote = (
    <span
      className={cn(
        out,
        "flex shrink-0 items-center gap-1 py-1 text-xs leading-none font-medium text-hp-ink opacity-0",
        frozen && cn("opacity-100", in420, !resting && "delay-[200ms]"),
      )}
      data-workflow-sent
    >
      <Glyph className="size-3" d={icon.lock} />
      Frozen
    </span>
  );
  return (
    <div className="grid w-[min(100%-48px,320px)]" data-workflow>
      <FlowStep lead={<TeamStack size={28} team={[cast.client, cast.freelancer]} />} lit title="Sara and Hamza disagree">
        Sara isn&apos;t happy with the final cut.
      </FlowStep>
      <FlowLine drawn={drawn} />
      <FlowStep
        badge={frozenNote}
        glyph={icon.lock}
        lit={frozen || at("send")}
        pressed={step === "send"}
        title={`${milestone.amount} frozen`}
      >
        Neither of them can take it until it&apos;s sorted out.
      </FlowStep>
    </div>
  );
}

/** One line of the watermark rule; `lit` highlights it. */
function RuleLine({ lit, children }: { lit: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "before:absolute before:inset-0 before:bg-hp-hairline before:opacity-0 before:transition-opacity before:duration-150 before:ease-in before:content-['']",
        lit && "before:opacity-100 before:duration-200 before:ease-out",
      )}
    >
      {children}
    </span>
  );
}

/** Watermark until approved: the rule highlights, the marked preview loads, then approval drops the mark. */
export function Watermark({ at }: DemoProps) {
  const mounted = at("mount");
  const released = at("pick");
  return (
    <div className="grid w-[calc(100%-40px)] grid-cols-[1fr_auto] items-center gap-4 max-desktop:grid-cols-1 max-desktop:justify-items-center">
      {/* The rule in plain words: who sends, what the client sees before and after approving. */}
      <div className="m-0 grid overflow-hidden rounded-xl bg-hp-well py-2 text-[13px] leading-[1.35] font-normal text-hp-subtle shadow-hp-well max-desktop:justify-self-stretch [&>span]:relative [&>span]:flex [&>span]:items-center [&>span]:gap-2.5 [&>span]:px-4 [&>span]:py-2 [&_b]:font-medium [&_b]:text-hp-ink [&_span>span]:relative">
        <span>
          <Face className="relative" size={24} who={cast.freelancer} />
          <span>
            <b>Hamza</b> uploads the final cut
          </span>
        </span>
        <RuleLine lit={at("type") && !released}>
          <Face className="relative" size={24} who={cast.client} />
          <span>
            <b>Before Sara approves:</b> a preview with a watermark
          </span>
        </RuleLine>
        <RuleLine lit={released}>
          <Face className="relative" size={24} who={cast.client} />
          <span>
            <b>After Sara approves:</b> the clean file
          </span>
        </RuleLine>
      </div>
      <div className="w-[198px] overflow-hidden rounded-xl bg-hp-raised shadow-hp-raised">
        <div className="border-b border-hp-line px-2.5 py-[7px] text-[11px] leading-none font-medium text-hp-subtle">
          milepay.app/m/m2
        </div>
        <div className="relative h-[186px]">
          <div
            className={cn(
              out,
              "absolute inset-3.5 grid content-start gap-2 [&>i]:h-2 [&>i]:rounded [&>i]:bg-hp-field [&>i:nth-of-type(1)]:w-[60%] [&>i:nth-of-type(3)]:w-[75%]",
              mounted && "opacity-0",
            )}
          >
            <i />
            <i />
            <i />
          </div>
          <div
            className={cn(
              out,
              "absolute inset-2.5 translate-y-2.5 overflow-hidden rounded-lg bg-hp-field opacity-0",
              mounted && "translate-y-0 opacity-100 duration-[480ms] ease-hp",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt=""
              className="absolute inset-0 size-full object-cover"
              decoding="async"
              loading="lazy"
              src="/milepay/film/designer-tablet-window.webp"
            />
            {/* The watermark: two diagonal lines of text, removed once approved. */}
            <span
              className={cn(
                "absolute inset-0 grid -rotate-[24deg] place-content-center gap-12 text-center text-[11px] leading-none font-semibold tracking-[0.14em] whitespace-nowrap text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.6)] transition-opacity duration-150 ease-in",
                released && "opacity-0 duration-[420ms] ease-hp",
              )}
            >
              <span>MILEPAY · NOT APPROVED</span>
              <span>MILEPAY · NOT APPROVED</span>
            </span>
            <span className="absolute inset-x-0 bottom-0 grid bg-black/65 px-2.5 py-1.5 text-[11px] leading-none font-medium text-white [&>span]:[grid-area:1/1]">
              <span className={cn(out, released && "opacity-0")}>Preview · not approved yet</span>
              <span className={cn(out, "flex items-center gap-1 opacity-0", released && cn("opacity-100", in320))}>
                <Glyph className="size-3" d={icon.check} />
                Approved · clean file
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A record nobody can change: an entry is shown, "Edit" is pressed, then the refusal and the history fade in. */
export function InsertOnlyLog({ step, at }: DemoProps) {
  const open = at("open");
  const refused = at("joined");
  return (
    <div className="relative aspect-[3/2] w-[min(100%-40px,300px)] overflow-hidden rounded-[14px] bg-hp-plate shadow-hp-raised">
      <div
        className={cn(
          out,
          "absolute inset-0 scale-[1.04] bg-hp-raised opacity-0",
          refused && "scale-100 opacity-100 duration-[520ms] ease-hp",
        )}
      >
        <span
          className={cn(
            out,
            "absolute top-2.5 right-2.5 flex h-8 -translate-y-1.5 items-center gap-1.5 rounded-lg bg-[#3a3a3a] px-2.5 text-[11px] leading-none font-semibold text-white opacity-0 shadow-[0_0_0_1px_rgba(255,255,255,0.16)]",
            refused && "translate-y-0 opacity-100 delay-200 duration-[420ms] ease-hp",
          )}
        >
          <Glyph className="size-3" d={icon.lock} />
          Can&apos;t edit
        </span>
        <p className="absolute top-3.5 left-3.5 m-0 text-xs leading-none font-medium text-hp-subtle">History</p>
        <ol className="absolute inset-x-3 top-[54px] m-0 grid list-none gap-1 p-0 text-[11px] leading-none">
          {history.map((entry) => (
            <li
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-[5px] text-hp-subtle",
                entry.n === 5 && "bg-hp-field text-hp-text",
              )}
              key={entry.n}
            >
              <Face size={16} who={entry.who} />
              <span className="min-w-0 flex-1 truncate font-medium">{entry.event}</span>
              <span className="tabular-nums">{entry.time}</span>
            </li>
          ))}
        </ol>
        <span className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 text-xs leading-none font-medium whitespace-nowrap text-hp-ink">
          <Glyph className="size-3.5" d={icon.check} />
          Nothing was changed
        </span>
      </div>
      <div
        className={cn(
          out,
          "absolute inset-0 grid place-content-center justify-items-center gap-1 text-center text-hp-ink",
          refused && "scale-[0.98] opacity-0",
        )}
      >
        <Face className="mb-1.5" size={36} who={cast.freelancer} />
        <b className="text-sm leading-[1.3] font-semibold">Hamza sent version 3</b>
        <span className="grid text-xs leading-[1.4] font-normal text-hp-muted [&>span]:[grid-area:1/1]">
          <span className={cn(out, open && "opacity-0")}>Saved Dec 1 at 05:42</span>
          <span className={cn(out, "opacity-0", open && cn("opacity-100", in320))}>Someone tries to change it</span>
        </span>
        <span
          className={cn(
            "mt-2.5 flex items-center gap-1.5 rounded-lg bg-hp-ink px-[18px] py-[7px] text-[13px] leading-none font-semibold text-hp-on-ink opacity-35 transition-[opacity,background-color] duration-150 ease-in",
            open && cn("opacity-100", in320),
            step === "press" && "bg-hp-ink/90 duration-100 ease-out",
          )}
        >
          <Glyph className="size-3.5" d={icon.pencil} />
          Edit
        </span>
      </div>
    </div>
  );
}
