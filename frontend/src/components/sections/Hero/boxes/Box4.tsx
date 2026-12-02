// Version 4: a mini cal.com card with the client's and the freelancer's avatars, and the
// knitted coin (the 150k) hopping along the line between them: it waits by the client in
// Draft, sits on the escrow lock once funded, edges forward on submit and approval, and
// lands with the freelancer on release.
import { cn } from "@/lib/cn";
import { BOX_TEXT, LockIcon, SETTLED, SPRING, StateText, type BoxProps, type Settled } from "./shared";

/** Where the coin sits on the line, from the client's avatar (0%) to the freelancer's (100%). */
const COIN_AT: Record<Settled, string> = {
  draft: "left-[16%] -top-[0.7em] scale-[0.8] rotate-[-14deg]",
  funded: "left-1/2 top-[-0.35em] rotate-[8deg]",
  submitted: "left-[58%] top-[-0.35em] rotate-[-6deg]",
  approved: "left-[66%] top-[-0.35em] rotate-[10deg]",
  released: "left-[92%] -top-[0.55em] rotate-[14deg]",
};

const AVATAR = "relative z-[1] size-[1.9em] flex-none rounded-full object-cover shadow-[0_0_0_0.14em_var(--color-hp-raised)]";

export function Box4({ step, state }: BoxProps) {
  const now = SETTLED[step];
  const released = now === "released";
  return (
    <span className={cn(BOX_TEXT, "relative block size-full text-hp-body")}>
      <span className="absolute inset-0 grid content-center gap-[0.35em] rounded-[0.75em] bg-hp-raised px-[0.55em] shadow-hp-raised">
        <span className="flex items-center justify-between gap-[0.4em]">
          <span className="font-semibold text-hp-ink">150k</span>
          <StateText className="justify-items-end text-[0.92em]" icons={false} step={step} />
        </span>
        <span className="relative flex items-center justify-between">
          <img
            alt=""
            className={AVATAR}
            decoding="async"
            draggable={false}
            height={512}
            src="/milepay/avatars/sara-northwind.webp"
            width={512}
          />
          {/* The line between them, with the escrow lock in the middle. */}
          <span className="absolute inset-x-[1.9em] top-1/2 h-0 border-t-[0.12em] border-dashed border-hp-line-2" />
          <span
            className={cn(
              "absolute top-1/2 left-1/2 grid size-[1.15em] -translate-1/2 place-items-center rounded-[0.3em] bg-hp-field text-hp-body shadow-[inset_0_0_0_1px_var(--color-hp-line)] transition-colors duration-200 [&_svg]:size-[0.7em]",
              (now === "funded" || now === "submitted" || now === "approved") && "bg-hp-slot-selected text-hp-on-ink",
            )}
          >
            <LockIcon />
          </span>
          <img
            alt=""
            className={cn(
              AVATAR,
              "transition-shadow duration-300",
              released && "shadow-[0_0_0_0.14em_var(--color-hp-accent)]",
            )}
            decoding="async"
            draggable={false}
            height={512}
            src="/milepay/avatars/bilal-ahmed.webp"
            width={512}
          />
          {/* The coin travels across the line between the avatars' centres. */}
          <span className="pointer-events-none absolute inset-y-0 right-[0.95em] left-[0.95em]">
            <img
              alt=""
              className={cn(
                "absolute z-[2] w-[1.75em] max-w-none -translate-x-1/2 drop-shadow-[0_0.15em_0.22em_rgba(56,72,230,0.28)] transition-[left,top,rotate,scale] duration-700 motion-reduce:transition-none",
                SPRING,
                COIN_AT[now],
                state === "picked" && "scale-[0.85]",
              )}
              decoding="async"
              draggable={false}
              height={320}
              src="/milepay/hero-box/coin.webp"
              width={275}
            />
          </span>
        </span>
      </span>
    </span>
  );
}
