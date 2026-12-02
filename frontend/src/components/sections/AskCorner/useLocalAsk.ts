"use client";

// Stand-in for cal.com's `useAsk` hook. The real one streams an answer from /api/faq; this one
// never calls a server: it picks the best entry from MilePay's FAQ by keywords and "streams" it
// word by word, through the same states (thinking → streaming → done, or stopped), so the
// palette's UI and animations behave as on cal.com.
import { useCallback, useEffect, useRef, useState } from "react";
import { answerText, findAnswer, type FaqEntry } from "./faq";

export type AskStatus = "idle" | "thinking" | "streaming" | "done" | "stopped" | "error";
type AskState = { question: string; text: string; status: AskStatus; error: string | null; entry: FaqEntry | null };

const IDLE: AskState = { question: "", text: "", status: "idle", error: null, entry: null };
const THINKING_MS = 700;
const WORD_MS = 24;

/** `whole`: skip the word-by-word reveal (reduced motion) and show the answer when complete. */
export function useLocalAsk({ whole }: { whole: boolean }) {
  const [state, setState] = useState<AskState>(IDLE);
  const timers = useRef<number[]>([]);
  const partial = useRef("");

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // Stop mid-answer: keep what has been "streamed" so far.
  const stop = useCallback(() => {
    clear();
    setState((s) =>
      s.status === "thinking" || s.status === "streaming" ? { ...s, text: partial.current, status: "stopped" } : s,
    );
  }, []);

  const reset = useCallback(() => {
    clear();
    setState(IDLE);
  }, []);

  const ask = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (!question) return;
      clear();
      partial.current = "";
      const entry = findAnswer(question);
      setState({ question, text: "", status: "thinking", error: null, entry });
      const words = answerText(entry).split(/(?<=\s)/);
      // After a short "Reading the FAQ…", reveal the answer a word at a time.
      words.forEach((_, i) => {
        timers.current.push(
          window.setTimeout(
            () => {
              partial.current = words.slice(0, i + 1).join("");
              if (!whole) setState((s) => ({ ...s, text: partial.current, status: "streaming" }));
            },
            THINKING_MS + i * WORD_MS,
          ),
        );
      });
      timers.current.push(
        window.setTimeout(
          () => setState((s) => ({ ...s, text: partial.current, status: "done" })),
          THINKING_MS + words.length * WORD_MS,
        ),
      );
    },
    [whole],
  );

  useEffect(() => clear, []);

  return {
    ...state,
    ask,
    stop,
    reset,
    busy: state.status === "thinking" || state.status === "streaming",
  };
}
