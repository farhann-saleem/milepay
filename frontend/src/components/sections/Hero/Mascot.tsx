// The knitted mascot that sits in the headline where the lock used to be (OrionEdits style:
// tilted a little, a soft blue glow under it, popping in and floating with the other assets).
// When the milestone chip reaches Released it does a small happy hop.
import { cn } from "@/lib/cn";
import type { Step } from "./data";

/** The five Codex versions in public/milepay/orion/. Change HERO_MASCOT to swap. */
export const MASCOTS = ["v1-padlock", "v2-vault", "v3-coinpouch", "v4-shield", "v5-piggy"] as const;
export const HERO_MASCOT: (typeof MASCOTS)[number] = "v1-padlock";

export function Mascot({ step }: { step: Step }) {
  return (
    <img
      alt=""
      className={cn(
        "block size-full rotate-[-6deg] object-contain [filter:drop-shadow(0_0.03em_0.06em_rgba(56,72,230,0.16))]",
        step === "released" && "animate-[mp-hop_0.6s_cubic-bezier(0.2,1.3,0.4,1)] motion-reduce:animate-none",
      )}
      decoding="async"
      draggable={false}
      height={320}
      key={step === "released" ? "hop" : "rest"}
      src={`/milepay/orion/${HERO_MASCOT}.webp`}
      width={320}
    />
  );
}
