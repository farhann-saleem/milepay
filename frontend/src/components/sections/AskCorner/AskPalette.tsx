"use client";

// The Ask palette (cal.com's CommandPaletteDialog): a dialog with a pill-shaped field that
// suggests questions, searches MilePay's pages as you type and can "Ask MilePay" anything.
// Opens with ⌘K / Ctrl+K, the corner button, or an `open-command-palette` window event; closes
// with Escape (which first returns from an answer to the list), an outside press, or
// `close-command-palette`. Answers come from `useLocalAsk`, which matches MilePay's FAQ
// locally: nothing is sent anywhere.
import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { ScrollArea } from "@base-ui/react/scroll-area";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useStill } from "@/lib/motion";
import { AskAnswer, FOCUS_RING } from "./AskAnswer";
import { commandScore } from "./commandScore";
import { answerLinks, FAQ, SUGGESTED } from "./faq";
import { ArrowUpIcon, ExternalLinkIcon, MessageIcon, SquareIcon } from "./icons";
import { opensDemo, SITE_LINKS, whereLabel, type SiteLink } from "./links";
import { GlobePoster, ParticleOrb, type OrbState } from "./ParticleOrb";
import { useLocalAsk } from "./useLocalAsk";

export type AskRequest = { question: string; source?: "sales" };
export type PaletteStart = "open" | "prefetch";

const SURFACE =
  "border border-[color-mix(in_srgb,var(--color-hp-ink)_12%,transparent)] bg-hp-raised text-hp-ink shadow-sm/5";
/** Where answers come from, shown beside the question (plain text: no tag chip). */
const SOURCE = "MilePay FAQ";

/** The orb beside the field: live particles, or a still poster with reduced motion. */
function AskOrb({ size, state }: { size: number; state: OrbState }) {
  const still = useStill();
  const shape = { size, particleCount: size > 20 ? 120 : 64, dotScale: 1.25, minOpacity: 0.3, brightnessScale: 1.2 };
  return (
    <span aria-hidden="true" className="shrink-0 text-hp-ink" data-orb={still ? "still" : "live"} style={{ width: size, height: size }}>
      {still ? <GlobePoster shape={shape} /> : <ParticleOrb {...shape} decorative state={state} />}
    </span>
  );
}

type Row = SiteLink & { value: string; score: number; kind: "ask" | "question" | "page" };
type Group = { value: string; priority: number; items: Row[] };

/** Does the text read like a question (so "Ask MilePay" should rank above page results)? */
const looksLikeQuestion = (text: string) =>
  /[?؟]$/.test(text) ||
  /^(what|what's|how|is|are|can|could|does|do|why|when|where|which|who|should|will|would)\b/i.test(text) ||
  text.split(/\s+/).length >= 4;

const questionRow = (question: string, score: number): Row => ({
  href: `ask:${question}`,
  title: question,
  group: "Questions",
  value: `question:${question}`,
  score,
  kind: "question",
});

/** FAQ questions: the suggested ones before typing, then the best fuzzy matches (at most 3). */
function rankQuestions(query: string): Group | null {
  const q = query.trim();
  if (!q) return { value: "Suggested questions", priority: 1, items: SUGGESTED.map((question) => questionRow(question, 1)) };
  const items = FAQ.map((entry) => ({ entry, score: commandScore(entry.question, q) }))
    .filter(({ score }) => score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ entry, score }) => questionRow(entry.question, score));
  return items.length ? { value: "Questions", priority: items[0]?.score ?? 0, items } : null;
}

/** Questions, then pages grouped and ranked by fuzzy score, plus the "Ask MilePay: <query>" row while typing. */
function rankLinks(links: SiteLink[], query: string): Group[] {
  const q = query.trim();
  const questions = rankQuestions(q);
  const groups = new Map<string, Group>();
  for (const link of links) {
    const score = q ? commandScore(`${link.title} ${link.href} ${link.group} ${link.keywords ?? ""}`, q) : 1;
    if (score <= 0) continue;
    let group = groups.get(link.group);
    if (!group) {
      group = { value: link.group, priority: score, items: [] };
      groups.set(link.group, group);
    }
    group.priority = Math.max(group.priority, score);
    group.items.push({ ...link, value: `${link.group}:${link.title}`, score, kind: "page" });
  }
  const limit = q ? 8 : 10;
  const ranked = [...groups.values()]
    .sort((a, b) => b.priority - a.priority)
    .map((group) => ({ ...group, items: group.items.sort((a, b) => b.score - a.score).slice(0, limit) }));
  const withQuestions = questions ? [questions, ...ranked] : ranked;
  if (!q) return withQuestions;
  const askGroup: Group = {
    value: "ask",
    priority: 0,
    items: [{ href: "ask", title: q, group: "ask", value: `ask:${q}`, score: 0, kind: "ask" }],
  };
  return looksLikeQuestion(q) || !withQuestions.length ? [askGroup, ...withQuestions] : [...withQuestions, askGroup];
}

/** Where focus goes on close: the corner button when it's visible. */
function cornerButton() {
  const button = document.querySelector<HTMLElement>("[data-ask-corner] button");
  return !button?.checkVisibility() || button;
}

/** Fade the panel's top/bottom edge while it has more to scroll that way. */
function useScrollFade(panel: HTMLDivElement | null) {
  useEffect(() => {
    if (!panel) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const scroller = panel.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]") ?? panel;
      const above = scroller.scrollTop > 2;
      const below = scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2;
      panel.dataset.fade = above && below ? "both" : above ? "top" : below ? "bottom" : "none";
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    panel.addEventListener("scroll", schedule, { passive: true, capture: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(panel);
    const mutations = new MutationObserver(schedule);
    mutations.observe(panel, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      panel.removeEventListener("scroll", schedule, { capture: true });
      resize.disconnect();
      mutations.disconnect();
    };
  }, [panel]);
}

export function AskPalette({ start, askRequest }: { start: PaletteStart; askRequest: AskRequest | null }) {
  const still = useStill();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"list" | "answer">("list");
  const ask = useLocalAsk({ whole: still });
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const setPanelRef = useCallback((el: HTMLDivElement | null) => {
    panelRef.current = el;
    setPanel(el);
  }, []);
  useScrollFade(panel);

  // Opened by the shortcut or a click before this mounted: open on the next frame.
  useEffect(() => {
    if (start !== "open") return;
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ⌘K / Ctrl+K toggles; window events open or close it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    const onClose = () => setOpen(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpen);
    window.addEventListener("close-command-palette", onClose);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpen);
      window.removeEventListener("close-command-palette", onClose);
    };
  }, []);

  // Tell the corner button whether the palette is open (it swaps the orb for an ×).
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("ask-palette", { detail: { open } }));
  }, [open]);

  // Closing clears the field, the answer and goes back to the list.
  const { reset, ask: askQuestion } = ask;
  useEffect(() => {
    if (open) return;
    setQuery("");
    setMode("list");
    reset();
  }, [open, reset]);

  // A question handed over from elsewhere (e.g. the sales form) is asked straight away.
  const handled = useRef<AskRequest | null>(null);
  useEffect(() => {
    if (!askRequest || handled.current === askRequest) return;
    const frame = requestAnimationFrame(() => {
      handled.current = askRequest;
      setOpen(true);
      askQuestion(askRequest.question);
      setQuery("");
      setMode("answer");
      panelRef.current?.scrollTo({ top: 0 });
    });
    return () => cancelAnimationFrame(frame);
  }, [askRequest, askQuestion]);

  const groups = useMemo(() => rankLinks(SITE_LINKS, query), [query]);

  const submit = (text: string) => {
    if (!text.trim()) return;
    askQuestion(text);
    setQuery("");
    setMode("answer");
    panelRef.current?.scrollTo({ top: 0 });
  };
  // Back from an answer to the list, with the question in the field to edit.
  const backToList = () => {
    ask.stop();
    setMode("list");
    setQuery(ask.question);
  };
  const choose = (row: Row) => {
    if (row.kind === "ask") return submit(query);
    if (row.kind === "question") return submit(row.title);
    setOpen(false);
    window.location.assign(row.href);
  };
  const { next, links } = answerLinks(ask.entry);

  const settled = ask.status === "done" || ask.status === "stopped";
  const orbState: OrbState = ask.status === "thinking" ? "analyzing" : ask.status === "streaming" ? "talking" : "idle";
  const stoppedNote = <p className="m-0 text-[14px] text-hp-muted">You stopped the answer here.</p>;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next, details) => {
        const target = details.event?.target;
        // Clicks on the corner button toggle it themselves.
        if (!next && details.reason === "outside-press" && target instanceof Element && target.closest("[data-ask-corner]")) {
          details.cancel();
          return;
        }
        if (!next && details.reason === "escape-key" && mode === "answer") {
          details.cancel();
          backToList();
          return;
        }
        setOpen(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          className="fixed inset-0 z-50 transition-opacity ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 supports-[-webkit-touch-callout:none]:absolute bg-black/50 duration-150 data-ending-style:duration-100 motion-reduce:transition-none"
          data-slot="command-dialog-backdrop"
        />
        <Dialog.Viewport
          className="fixed inset-0 z-50 flex flex-col items-center px-4 py-[max(--spacing(4),4vh)] sm:py-[10vh] pb-[calc(16px+52px+12px+env(safe-area-max-inset-bottom,0px))] max-sm:px-3 sm:pb-[calc(24px+56px+12px)]"
          data-slot="command-dialog-viewport"
        >
          <Dialog.Popup
            aria-label="Search MilePay or ask a question"
            className="flex max-h-full min-h-0 w-full max-w-[680px] flex-col outline-none transition-[opacity,translate] duration-150 ease-out data-ending-style:-translate-y-px data-starting-style:-translate-y-px data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 motion-reduce:transition-none"
            data-slot="command-dialog-popup"
            finalFocus={cornerButton}
            initialFocus={inputRef}
          >
            <Autocomplete.Root
              autoHighlight="always"
              filter={null}
              inline
              items={mode === "answer" ? [] : groups}
              keepHighlight
              onValueChange={setQuery}
              open
              value={query}
            >
              <div
                className={cn(
                  SURFACE,
                  "flex h-12 shrink-0 items-center gap-2.5 rounded-full ps-3 pe-1.5 transition-colors duration-150 ease-out focus-within:border-[color-mix(in_srgb,var(--color-hp-ink)_24%,transparent)] motion-reduce:transition-none sm:h-14 sm:ps-3.5 sm:pe-2",
                )}
                data-ask-bar
              >
                <AskOrb size={28} state={orbState} />
                <Autocomplete.Input
                  ref={inputRef}
                  aria-label={mode === "answer" ? "Ask another question" : "Search pages or ask anything"}
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 truncate bg-transparent text-[16px] text-hp-ink outline-none placeholder:text-hp-muted sm:text-[15px]"
                  dir="auto"
                  enterKeyHint="send"
                  maxLength={300}
                  onKeyDown={(event) => {
                    if (mode !== "answer") return;
                    // In an answer: Backspace on an empty field goes back; Enter asks a follow-up.
                    if (event.key === "Backspace" && !query) {
                      event.preventDefault();
                      backToList();
                    } else if (event.key === "Enter" && query.trim()) {
                      event.preventDefault();
                      submit(query);
                    }
                  }}
                  placeholder={mode === "answer" ? "Ask another question…" : "Ask anything, or search pages…"}
                />
                {ask.busy ? (
                  <button
                    aria-label="Stop the answer"
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors duration-100 ease-out active:bg-[color-mix(in_srgb,var(--color-foreground)_85%,var(--color-background))] sm:size-10",
                      FOCUS_RING,
                    )}
                    onClick={ask.stop}
                    onMouseDown={(event) => event.preventDefault()}
                    type="button"
                  >
                    <SquareIcon className="size-3 fill-current" />
                  </button>
                ) : (
                  <button
                    aria-label="Ask MilePay"
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-[background-color,opacity] duration-100 ease-out enabled:active:bg-[color-mix(in_srgb,var(--color-foreground)_85%,var(--color-background))] disabled:opacity-35 sm:size-10",
                      FOCUS_RING,
                    )}
                    disabled={!query.trim()}
                    onClick={() => submit(query)}
                    onMouseDown={(event) => event.preventDefault()}
                    type="button"
                  >
                    <ArrowUpIcon className="size-4" />
                  </button>
                )}
              </div>
              <div
                className={cn(
                  SURFACE,
                  "mt-2 flex min-h-0 flex-col overflow-hidden rounded-[24px] sm:max-h-[min(520px,calc(100dvh-14rem))] [&_[data-slot=scroll-area-scrollbar][data-orientation=vertical]]:my-5 [&_[data-slot=scroll-area-scrollbar][data-orientation=vertical]]:me-1.5 [&_[data-slot=scroll-area-viewport]]:pe-2.5",
                )}
              >
                <div
                  ref={setPanelRef}
                  className={cn(
                    "min-h-0 flex-1 overflow-y-auto overscroll-contain data-[fade=both]:[mask-image:linear-gradient(to_bottom,transparent,black_28px,black_calc(100%-28px),transparent)] data-[fade=bottom]:[mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)] data-[fade=top]:[mask-image:linear-gradient(to_bottom,transparent,black_28px)]",
                    mode === "answer" && "my-4",
                  )}
                  data-ask-panel
                >
                  {mode === "answer" ? (
                    <section aria-label="Answer from MilePay's FAQ" className="px-5 py-1 max-sm:px-4 max-sm:py-0">
                      <p className="m-0 mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px] text-hp-muted">
                        <span className="shrink-0 font-medium text-hp-body">{SOURCE} ·</span>
                        <span className="min-w-0 break-words" data-ask-question dir="auto">
                          {ask.question}
                        </span>
                      </p>
                      <div aria-busy={ask.busy} aria-live="polite">
                        {ask.status === "thinking" || (still && ask.status === "streaming") ? (
                          <p className="m-0 text-[14px] text-hp-muted" data-ask-reading>
                            Reading the FAQ…
                          </p>
                        ) : null}
                        {ask.text ? (
                          <AskAnswer
                            links={links}
                            next={next}
                            note={ask.status === "stopped" ? stoppedNote : null}
                            onFollowup={submit}
                            onNavigate={() => setOpen(false)}
                            settled={settled}
                            text={ask.text}
                          />
                        ) : ask.status === "stopped" ? (
                          stoppedNote
                        ) : null}
                      </div>
                    </section>
                  ) : (
                    <>
                      <Autocomplete.Empty
                        className="not-empty:p-2 text-center text-base sm:text-sm not-empty:py-10 text-hp-muted"
                        data-slot="command-empty"
                      />
                      <PaletteList>
                        {(group: Group, index: number) => (
                          <Fragment key={group.value}>
                            {index > 0 ? (
                              <Autocomplete.Separator className="mx-2 h-px bg-border last:hidden my-2" data-slot="command-separator" />
                            ) : null}
                            <Autocomplete.Group className="[[role=group]+&]:mt-1.5" data-slot="command-group" items={group.items}>
                              {group.value === "ask" ? null : (
                                <Autocomplete.GroupLabel
                                  className="px-2 py-1.5 font-medium text-muted-foreground text-xs"
                                  data-slot="command-group-label"
                                >
                                  {group.value}
                                </Autocomplete.GroupLabel>
                              )}
                              <Autocomplete.Collection>
                                {(row: Row) => <PaletteRow key={row.value} onChoose={choose} row={row} />}
                              </Autocomplete.Collection>
                            </Autocomplete.Group>
                          </Fragment>
                        )}
                      </PaletteList>
                    </>
                  )}
                </div>
              </div>
            </Autocomplete.Root>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** One result: a suggested question, a page (title, where it opens, ↗ into the demo app) or the "Ask MilePay: …" row. */
function PaletteRow({ row, onChoose }: { row: Row; onChoose: (row: Row) => void }) {
  return (
    <Autocomplete.Item
      className="flex cursor-default select-none items-center px-2 text-base outline-none data-disabled:pointer-events-none data-disabled:opacity-64 sm:min-h-7 sm:text-sm py-1.5 min-h-10 gap-2.5 rounded-[10px] text-hp-ink data-highlighted:bg-[color-mix(in_srgb,var(--color-hp-ink)_7%,transparent)] data-highlighted:text-hp-ink"
      data-ask-row={row.kind === "ask" ? "" : undefined}
      data-ask-question-row={row.kind === "question" ? "" : undefined}
      data-slot="command-item"
      onClick={() => onChoose(row)}
      value={row}
    >
      {row.kind === "ask" ? (
        <>
          <AskOrb size={18} state="idle" />
          <span className="min-w-0 flex-1 truncate" dir="auto">
            <span className="text-hp-muted">Ask MilePay: </span>
            {row.title}
          </span>
          <span className="ms-auto shrink-0 ps-4 text-hp-muted text-xs max-sm:hidden">{SOURCE}</span>
        </>
      ) : row.kind === "question" ? (
        <>
          <MessageIcon className="size-[18px] shrink-0 text-hp-muted" />
          <span className="min-w-0 flex-1 truncate" dir="auto">
            {row.title}
          </span>
          <span className="ms-auto shrink-0 ps-4 text-hp-muted text-xs max-sm:hidden">{SOURCE}</span>
        </>
      ) : (
        <>
          <span className="min-w-0 truncate">{row.title}</span>
          <span className="ms-auto min-w-0 shrink-[999] truncate ps-4 text-hp-muted text-xs">{whereLabel(row.href)}</span>
          {opensDemo(row.href) ? <ExternalLinkIcon className="size-3.5 shrink-0 text-hp-muted" /> : null}
        </>
      )}
    </Autocomplete.Item>
  );
}

const SCROLLBAR =
  "m-1 flex opacity-0 transition-opacity delay-300 data-[orientation=horizontal]:h-1.5 data-[orientation=vertical]:w-1.5 data-[orientation=horizontal]:flex-col data-hovering:opacity-100 data-scrolling:opacity-100 data-hovering:delay-0 data-scrolling:delay-0 data-hovering:duration-100 data-scrolling:duration-100";

/** The results list inside cal.com's ScrollArea (edge fades, scrollbar gutter). */
function PaletteList({ children }: { children: (group: Group, index: number) => ReactNode }) {
  return (
    <ScrollArea.Root className="size-full min-h-0">
      <ScrollArea.Viewport
        className="h-full rounded-[inherit] outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background data-has-overflow-y:overscroll-y-contain data-has-overflow-x:overscroll-x-contain mask-t-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-start)))] mask-b-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-end)))] mask-l-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-start)))] mask-r-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-end)))] [--fade-size:1.5rem] data-has-overflow-y:pe-2.5 data-has-overflow-x:pb-2.5"
        data-slot="scroll-area-viewport"
        role="presentation"
      >
        <ScrollArea.Content data-slot="scroll-area-content" style={{ minWidth: 0 }}>
          <Autocomplete.List className="in-data-has-overflow-y:pe-3 not-empty:scroll-py-2 not-empty:p-2" data-slot="command-list">
            {children}
          </Autocomplete.List>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      {(["vertical", "horizontal"] as const).map((orientation) => (
        <ScrollArea.Scrollbar key={orientation} className={SCROLLBAR} data-slot="scroll-area-scrollbar" orientation={orientation}>
          <ScrollArea.Thumb className="relative flex-1 rounded-full bg-foreground/20" data-slot="scroll-area-thumb" />
        </ScrollArea.Scrollbar>
      ))}
      <ScrollArea.Corner data-slot="scroll-area-corner" />
    </ScrollArea.Root>
  );
}
