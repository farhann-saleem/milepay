// Version 3: a knitted invoice with googly eyes (OrionEdits' wool mascots, made with Codex) that
// collects what happens to the milestone: a knitted coin drops on when it is funded, the
// invoice leans in when the work is submitted, a green stitched seal stamps it on approval and
// the coin jumps on release. A small cal.com style label beside it says the amount and state.
import { cn } from "@/lib/cn";
import { BOX_TEXT, SETTLED, SPRING, StateText, level, type BoxProps } from "./shared";

export function Box3({ step }: BoxProps) {
  const now = SETTLED[step];
  const at = level(step);
  return (
    <span className={cn(BOX_TEXT, "relative block size-full text-hp-body")}>
      <span className="absolute inset-y-[0.5em] right-0 left-[3.35em] grid content-center gap-[0.15em] rounded-[0.6em] bg-hp-raised pr-[0.4em] pl-[0.95em] shadow-hp-raised">
        <span className="font-semibold text-hp-ink">150k</span>
        <StateText className="text-[0.92em]" icons={false} step={step} />
      </span>
      <span
        className={cn(
          "absolute -top-[0.75em] left-[0.1em] h-[5.9em] w-[3.97em] origin-bottom transition-[rotate,translate,scale] duration-500 motion-reduce:transition-none",
          SPRING,
          at === 2 ? "translate-x-[0.15em] rotate-[5deg]" : "rotate-[-6deg]",
          step === "fund" || step === "submit" || step === "approve" ? "scale-[0.94]" : "",
        )}
      >
        <img
          alt=""
          className="absolute inset-0 size-full max-w-none drop-shadow-[0_0.3em_0.45em_rgba(56,72,230,0.2)]"
          decoding="async"
          draggable={false}
          height={360}
          src="/milepay/hero-box/receipt.webp"
          width={242}
        />
        {/* Seal: stamps down from big and tilted once approved. */}
        <img
          alt=""
          className={cn(
            "absolute bottom-[0.55em] left-[0.2em] w-[2.2em] max-w-none rotate-[-14deg] drop-shadow-[0_0.12em_0.18em_rgba(0,0,0,0.25)] transition-[opacity,scale,rotate] duration-300 ease-[cubic-bezier(0.3,1.5,0.5,1)] motion-reduce:transition-none",
            at >= 3 ? "scale-100 opacity-100" : "scale-[1.9] rotate-[-30deg] opacity-0",
          )}
          decoding="async"
          draggable={false}
          height={280}
          src="/milepay/hero-box/stamp.webp"
          width={262}
        />
        {/* Coin: drops on when funded, jumps when released. */}
        <img
          alt=""
          className={cn(
            "absolute right-[-0.55em] bottom-[-0.1em] w-[2.1em] max-w-none drop-shadow-[0_0.15em_0.2em_rgba(0,0,0,0.22)] transition-[opacity,translate,rotate] duration-500 motion-reduce:animate-none motion-reduce:transition-none",
            SPRING,
            at >= 1 ? "translate-y-0 rotate-[12deg] opacity-100" : "-translate-y-[2.2em] rotate-[-20deg] opacity-0",
            now === "released" && "animate-[mp-coin-jump_0.9s_cubic-bezier(0.2,1.3,0.4,1)_both]",
          )}
          decoding="async"
          draggable={false}
          height={320}
          key={now === "released" ? "jump" : "rest"}
          src="/milepay/hero-box/coin.webp"
          width={275}
        />
      </span>
    </span>
  );
}
