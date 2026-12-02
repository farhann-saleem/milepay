"use client";

// The tax demo (cal.com's Events demo with MilePay content): a sentence types itself, ⌘⏎ asks the
// server for the tax, the draft card flips to Calculated, the tax card shows the export result,
// "Compare with a local client" fills in the domestic column, and the tax function's bubble sums
// up the difference. Runs once, the first time it scrolls into view.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useArrived, useOnScreen, useStill } from "@/lib/motion";
import { CompanyMark } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { LockKey, Wordmark } from "./Avatars";
import { Print } from "./Print";
import {
  DIFFERENCE,
  EXAMPLE_NOTE,
  dropSpring,
  exitDown,
  fields,
  milestone,
  phases,
  photos,
  polaroids,
  sentence,
  spring,
  taxCases,
  timing,
  type Phase,
} from "./data";

type Step = { at: "typing"; field: number; chars: number } | { at: Phase };
type Values = string[];

/** True once the step has moved past field `i` (that field shows its full value). */
const pastField = (step: Step, i: number) => step.at !== "typing" || i < step.field;
/** True once the demo has reached `phase` (or a later one). */
const reached = (step: Step, phase: Phase) =>
  step.at !== "typing" && phases.indexOf(step.at) >= phases.indexOf(phase);

const values: Values = fields.map((f) => sentence[f.key]);

/** Every step of the script with how long it is held: type each field letter by letter, then the phases. */
function buildScript() {
  const script: { step: Step; hold: number }[] = [];
  values.forEach((value, field) => {
    script.push({ step: { at: "typing", field, chars: 0 }, hold: timing.fieldStart });
    for (let chars = 1; chars <= value.length; chars++) {
      script.push({ step: { at: "typing", field, chars }, hold: timing.char });
    }
  });
  script.push({ step: { at: "typing", field: values.length, chars: 0 }, hold: timing.sentenceDone });
  for (const phase of phases) script.push({ step: { at: phase }, hold: timing.phase[phase] });
  return script;
}
const script = buildScript();

/**
 * Walks through the script one timeout at a time. Waits while off-screen or the tab is hidden
 * (resuming where it stopped), and jumps straight to the end for reduced motion.
 */
function useScript(started: boolean, onScreen: boolean, still: boolean) {
  const [index, setIndex] = useState(0);
  const current = script[Math.min(index, script.length - 1)] ?? { step: { at: "agent" } as Step, hold: 0 };
  useEffect(() => {
    if (!started || !onScreen || still || current.step.at === "agent") return;
    const timer = window.setTimeout(() => setIndex(index + 1), current.hold);
    return () => clearTimeout(timer);
  }, [started, onScreen, still, index, current.hold, current.step.at]);
  return still ? ({ at: "agent" } as Step) : current.step;
}

export function EventsDemo() {
  const [ref, arrived] = useArrived<HTMLDivElement>();
  const onScreen = useOnScreen(ref);
  const still = useStill();
  const step = useScript(arrived, onScreen, still);

  const typingField = step.at === "typing" ? step.field : fields.length;
  const calculated = reached(step, "done");
  const compared = reached(step, "guest");

  return (
    <div
      className="grid min-h-[560px] w-full grid-cols-2 rounded-[28px] bg-hp-surface p-3 text-left text-hp-text shadow-hp-float max-desktop:grid-cols-1 max-tablet:rounded-[22px] max-tablet:p-2"
      data-step={step.at}
      ref={ref}
    >
      <div className="relative flex flex-col gap-6 px-10 pt-8 pb-[132px] max-tablet:px-5 max-tablet:pt-5">
        <EditorBrand />
        <Sentence step={step} />
        <CreateButton pressing={step.at === "pressing"} ready={typingField === fields.length} />
        <AnimatePresence>{reached(step, "draft") && <DraftCard calculated={calculated} />}</AnimatePresence>
      </div>
      <div className="relative grid place-items-center overflow-hidden rounded-[18px] bg-hp-plate p-8 pb-[120px] max-desktop:min-h-[560px] max-tablet:min-h-[600px] max-tablet:p-3 max-tablet:pb-[112px]">
        <Polaroids hidden={calculated} step={step} />
        <AnimatePresence>
          {calculated && <TaxCard compared={compared} pressing={step.at === "guest"} />}
        </AnimatePresence>
        <AnimatePresence>{reached(step, "asking") && <TaxReply done={reached(step, "agent")} />}</AnimatePresence>
      </div>
    </div>
  );
}

/** MilePay wordmark and "Tax ledger" label at the top of the editor. */
function EditorBrand() {
  return (
    <div aria-hidden="true" className="mb-auto flex items-center gap-2 pb-8">
      <Wordmark height={18} />
      <span className="text-[12px] leading-[1.4] font-medium text-hp-body">Tax ledger</span>
    </div>
  );
}

/**
 * The sentence being typed. Invisible copies of every intermediate state are stacked in the same
 * grid cell so the paragraph keeps the height of its tallest version and never jumps.
 */
function Sentence({ step }: { step: Step }) {
  return (
    <p className="m-0 grid font-display text-[44px] leading-[1.1] text-pretty text-hp-quiet max-desktop:text-[38px] max-tablet:text-[28px] [&>span]:[grid-area:1/1]">
      <span className="sr-only">
        {"I'm billing "}
        {sentence.client} {sentence.amount}
        {" for "}
        {sentence.work}
        {". The client is "}
        {sentence.where}.
      </span>
      {fields.map((f, i) => (
        <span aria-hidden="true" className="invisible" key={f.key}>
          <SentenceText step={{ at: "typing", field: i, chars: 0 }} />
        </span>
      ))}
      <span aria-hidden="true" className="invisible">
        <SentenceText step={{ at: "agent" }} />
      </span>
      <span aria-hidden="true">
        <SentenceText step={step} />
      </span>
    </p>
  );
}

function SentenceText({ step }: { step: Step }) {
  const blank = (i: number) => <Blank i={i} step={step} />;
  return (
    <>
      {"I'm billing "}
      {blank(0)} {blank(1)}
      {" for "}
      {blank(2)}
      {". The client is "}
      {blank(3)}.
    </>
  );
}

/** One dashed blank: placeholder, then the value typing in with a caret, then the full value. */
function Blank({ step, i }: { step: Step; i: number }) {
  const value = values[i] ?? "";
  const active = step.at === "typing" && step.field === i;
  const chars = step.at === "typing" ? step.chars : 0;
  const text = pastField(step, i) ? value : active && chars > 0 ? value.slice(0, chars) : (fields[i]?.empty ?? "");
  return (
    <span
      className={cn(
        "rounded px-0.5 underline decoration-hp-muted/60 decoration-dashed decoration-[1.5px] underline-offset-[0.16em] transition-[color,background-color] duration-100 ease-out",
        pastField(step, i) && "text-hp-text",
        active && "bg-hp-well",
        // On the well, the quiet placeholder colour drops below 3:1 in light mode.
        active && chars === 0 && !pastField(step, i) && "text-hp-muted",
        active &&
          chars > 0 &&
          "text-hp-text after:ml-0.5 after:inline-block after:h-[0.8em] after:w-0.5 after:bg-hp-text after:align-[-0.05em] after:content-['']",
      )}
    >
      {text}
    </span>
  );
}

/** "Calculate tax ⌘⏎": turns dark when the sentence is complete and dims for a moment when pressed. */
function CreateButton({ ready, pressing }: { ready: boolean; pressing: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center gap-1.5 self-start rounded-[10px] bg-hp-well px-3 py-2 text-sm leading-none font-medium text-hp-body transition-[background-color,color] duration-100 ease-out",
        ready && "bg-hp-ink text-hp-on-ink",
        pressing && "bg-hp-ink/90",
      )}
    >
      Calculate tax{" "}
      <kbd className="inline-flex items-center gap-1" data-slot="kbd-group">
        <kbd
          className="pointer-events-none inline-flex select-none items-center justify-center gap-1 font-sans [&_svg:not([class*='size-'])]:size-3 h-auto min-w-0 rounded bg-current/12 px-[5px] py-0.5 text-[11px] leading-none font-medium text-inherit"
          data-slot="kbd"
        >
          <span className="win:hidden">⌘</span>
          <span className="hidden win:inline">Ctrl</span>
        </kbd>
        <kbd
          className="pointer-events-none inline-flex select-none items-center justify-center gap-1 font-medium font-sans text-xs [&_svg:not([class*='size-'])]:size-3 h-auto min-w-0 self-stretch rounded bg-current/12 px-[5px] text-inherit"
          data-slot="kbd"
        >
          <EnterIcon />
        </kbd>
      </kbd>
    </span>
  );
}

function EnterIcon() {
  return (
    <svg aria-hidden="true" className="size-[11px]" viewBox="0 0 12 12">
      <path
        d="M10 2.5v3.25a1.25 1.25 0 0 1-1.25 1.25H2.5m0 0L4.75 4.75M2.5 7l2.25 2.25"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.4"
      />
    </svg>
  );
}

/** Status shown as plain text with an icon (MilePay uses no pills): an open dot for Draft, a check once calculated. */
function DraftStatus({ calculated }: { calculated: boolean }) {
  return (
    <span
      className={cn(
        "mt-1 inline-flex! items-center gap-1 text-[11px] leading-normal font-medium text-warning-foreground",
        calculated && "text-success-foreground",
      )}
    >
      <svg aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" viewBox="0 0 24 24">
        {calculated ? <path d="M5 12l5 5 9-10" /> : <circle cx="12" cy="12" r="6" />}
      </svg>
      {calculated ? "Calculated" : "Draft"}
    </span>
  );
}

/** The draft that slides up from the bottom of the editor after ⌘⏎, then flips to Calculated. */
function DraftCard({ calculated }: { calculated: boolean }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="absolute right-7 bottom-6 left-7 grid grid-cols-[76px_auto_1fr_auto] items-center gap-4 overflow-hidden rounded-[14px] bg-hp-raised pr-4 text-[13px] leading-[1.4] font-normal text-hp-subtle shadow-hp-raised max-tablet:right-3 max-tablet:bottom-3 max-tablet:left-3 max-tablet:grid-cols-[64px_auto_1fr] [&_b]:block [&_b]:font-semibold [&_b]:text-hp-text [&_span]:block"
      exit={exitDown}
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      transition={spring}
    >
      <div className="h-[76px] max-tablet:h-16">
        <Print photo={photos.desk} width={640} />
      </div>
      <div className="tabular-nums">
        <b>{milestone.day}</b>
        <span>{milestone.ref}</span>
        <DraftStatus calculated={calculated} />
      </div>
      <div className="min-w-0">
        <b className="truncate">{milestone.title}</b>
        <span className="truncate">
          {taxCases.export.client} · {taxCases.export.kind}
        </span>
      </div>
      <span
        className={cn(
          "rounded-lg px-3 py-1.5 text-[13px] leading-none font-medium text-hp-text inset-ring inset-ring-hp-line-2 transition-opacity duration-200 ease-out max-tablet:hidden!",
          calculated && "opacity-0",
        )}
      >
        Calculate
      </span>
    </motion.div>
  );
}

/** Prints that drop onto the plate as each part of the sentence is typed; they fade out once calculated. */
function Polaroids({ step, hidden }: { step: Step; hidden: boolean }) {
  return (
    <div aria-hidden="true" className={cn("absolute inset-0 transition-opacity duration-200 ease-out", hidden && "opacity-0")}>
      <AnimatePresence>
        {polaroids.map(({ photo, after, x, y, rotate }) =>
          pastField(step, after) ? (
            <motion.figure
              animate={{ opacity: 1, y: 0, scale: 1, rotate }}
              className="absolute m-0 w-[42%] rounded-[3px] bg-hp-print-paper px-2 pt-2 pb-[30px] shadow-hp-print max-desktop:w-[30%] max-tablet:w-[44%] [&_canvas]:aspect-[5/4] [&_canvas]:h-auto"
              exit={exitDown}
              initial={{ opacity: 0, y: -36, scale: 1.12, rotate: rotate - 9 }}
              key={photo.src}
              style={{ left: x, top: y }}
              transition={dropSpring}
            >
              <Print photo={photo} width={640} />
            </motion.figure>
          ) : null,
        )}
      </AnimatePresence>
    </div>
  );
}

/** One side of the comparison. The domestic side shows an ellipsis until "Compare" is pressed. */
function TaxColumn({ side, filled }: { side: keyof typeof taxCases; filled: boolean }) {
  const c = taxCases[side];
  const value = (text: string, className: string) => (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        animate={{ opacity: 1, y: 0 }}
        className={cn("block tabular-nums", filled ? className : "text-hp-muted")}
        initial={{ opacity: 0, y: 6 }}
        key={filled ? "value" : "empty"}
        transition={spring}
      >
        {filled ? text : "…"}
      </motion.span>
    </AnimatePresence>
  );
  return (
    <div className="grid min-w-0 content-start gap-1" data-tax-side={side}>
      <span className="text-[12px] leading-[1.3] font-medium text-hp-subtle">{c.label}</span>
      <b className="flex min-w-0 items-start gap-1.5 text-[13px] leading-[1.3] font-semibold text-hp-ink">
        <CompanyMark className="mt-px" company={c.company} size={15} />
        <span className="min-w-0">
          {c.client}, {c.where}
        </span>
      </b>
      <span className="text-[12px] leading-[1.35] text-hp-body">
        {c.kind} · {c.rate}
      </span>
      <span className="mt-1.5 flex items-baseline gap-1 text-[12px] leading-[1.3] text-hp-subtle">
        Tax {value(c.tax, "font-semibold text-hp-ink")}
      </span>
      <span className="mt-1 text-[12px] leading-none text-hp-subtle">You keep</span>
      {value(c.keep, "font-display text-[22px] leading-[1.1] font-semibold text-hp-ink max-tablet:text-[19px]")}
    </div>
  );
}

/** The tax card: the milestone, the export result, then the local result next to it. */
function TaxCard({ compared, pressing }: { compared: boolean; pressing: boolean }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="relative w-full max-w-[400px] overflow-hidden rounded-[18px] bg-hp-surface shadow-hp-float"
      data-tax-card
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      transition={spring}
    >
      <div className="h-[104px] max-tablet:h-[80px] [&_canvas]:size-full [&_canvas]:object-cover">
        <Print photo={photos.laptop} width={640} />
      </div>
      <div className="grid gap-4 p-5 max-tablet:p-4">
        <div className="grid gap-1">
          <span className="text-[12px] leading-none font-medium text-hp-subtle tabular-nums">
            {milestone.ref} · PKR 150,000 milestone
          </span>
          <b className="font-display text-[22px] leading-[1.1] font-semibold text-balance text-hp-ink">{milestone.title}</b>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-hp-line pt-4" role="status">
          <TaxColumn filled side="export" />
          <TaxColumn filled={compared} side="domestic" />
        </div>
        <p className="m-0 text-[12px] leading-[1.4] text-hp-body">
          Worked out on the server. Domestic: {EXAMPLE_NOTE.toLowerCase()}.
        </p>
        <span
          aria-hidden="true"
          className={cn(
            "grid h-9 place-items-center rounded-[10px] bg-hp-ink text-sm leading-none font-medium text-hp-on-ink transition-opacity duration-100 ease-out",
            pressing && "opacity-90",
          )}
        >
          Compare with a local client
        </span>
      </div>
    </motion.div>
  );
}

/** The tax function's bubble: first what it is doing, then the difference between the two cases. */
function TaxReply({ done }: { done: boolean }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="absolute bottom-5 left-5 flex max-w-[320px] items-start gap-2.5 rounded-[14px] bg-hp-raised p-3 text-[13px] leading-[1.4] shadow-hp-raised max-tablet:right-3 max-tablet:bottom-3 max-tablet:left-3 max-tablet:max-w-none"
      data-tax-reply
      initial={{ opacity: 0, y: 12 }}
      transition={spring}
    >
      <LockKey size={28} />
      <span className="grid gap-0.5">
        <b className="font-semibold text-hp-ink">
          {done ? `Same invoice, ${DIFFERENCE} apart` : `${taxCases.domestic.client} is in Pakistan: domestic`}
        </b>
        <span className="text-hp-subtle">{done ? `Domestic tax uses ${EXAMPLE_NOTE.toLowerCase()}` : "Tax function, on the server"}</span>
      </span>
    </motion.div>
  );
}
