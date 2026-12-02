"use client";

// The request bar (cal.com's Discover search bar): orb, the request being typed (with a caret), who sends it and
// which milestone state it hits.
import { useRef, type ReactNode } from "react";
import { useOnScreen, useStill } from "@/lib/motion";
import { Face, type PersonKey } from "@/components/ui/People";
import { cn } from "@/lib/cn";
import { ArrowUpIcon, FlagIcon, UserIcon } from "./icons";
import { ParticleOrb, idleFrameDots } from "./ParticleOrb";
import { globeShape } from "./data";

export type SearchState = {
  what: string;
  where: string;
  when: string;
  /** The actor's photo, shown in place of the person icon once the request has been read. */
  face?: PersonKey;
  /** The request has been read: actor/state pills get a tinted background. */
  read?: boolean;
  /** Typing in progress: shows the caret and keeps the end of the text in view. */
  typing?: boolean;
};

type GlobeShape = typeof globeShape;

/** Static dots of the orb's idle pose (shown off-screen and for reduced motion). */
function GlobePoster({ shape }: { shape: GlobeShape }) {
  const { size, particleCount, dotScale, minOpacity, brightnessScale } = shape;
  const dots = idleFrameDots(size, particleCount, dotScale, minOpacity, brightnessScale);
  return (
    <svg aria-hidden="true" className="block size-full" fill="currentColor" focusable="false" viewBox={`0 0 ${size} ${size}`}>
      {dots.map((dot) => (
        <circle cx={dot.cx} cy={dot.cy} key={`${dot.cx}:${dot.cy}`} opacity={dot.opacity} r={dot.r} />
      ))}
    </svg>
  );
}

/** Small orb: animates on a canvas only while on screen (and not for reduced motion). */
function AgentGlobe({ shape, className }: { shape: GlobeShape; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const still = useStill();
  const live = onScreen && !still;
  return (
    <div
      aria-hidden="true"
      className={cn("text-hp-ink", className)}
      data-orb={live ? "live" : "still"}
      ref={ref}
      style={{ width: shape.size, height: shape.size }}
    >
      {live ? <ParticleOrb {...shape} decorative /> : <GlobePoster shape={shape} />}
    </div>
  );
}

/** An actor/state field (plain text, no pill); brightens once the request has been read. */
function SearchPill({ icon, children, read, small = false }: { icon: ReactNode; children: ReactNode; read: boolean; small?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-9 min-w-0 shrink items-center font-medium text-hp-muted transition-colors duration-200 ease-out motion-reduce:transition-none",
        small ? "gap-1.5 px-2 text-[14px]" : "gap-2 px-3 text-[15px]",
        read && "text-hp-ink",
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

const fieldShell =
  "rounded-[1.5rem] border border-hp-line bg-hp-surface p-[5px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-none";

/** Request bar; `stacked` is the phone layout with the state on its own row. */
export function DiscoverSearch({ state, stacked = false, className }: { state: SearchState; stacked?: boolean; className?: string }) {
  const query = (
    <span className="flex min-w-0 flex-1 items-center gap-2.5 ps-2.5">
      <AgentGlobe className="shrink-0" shape={globeShape} />
      <span className={cn("flex min-w-0 flex-1 overflow-hidden", state.typing && "justify-end")}>
        <span
          className={cn(
            "font-mono text-[15px] leading-6",
            state.typing ? "shrink-0 whitespace-nowrap" : "min-w-0 truncate",
            state.what ? "font-medium text-hp-ink" : "text-hp-subtle",
          )}
        >
          {state.what || "POST /milestones/:id/…"}
          {state.typing ? <span className="ml-px inline-block h-[1.05em] w-[1.5px] translate-y-[0.15em] bg-hp-ink" /> : null}
        </span>
      </span>
    </span>
  );
  const submit = (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-hp-ink text-hp-on-ink">
      <ArrowUpIcon className="size-[18px]" />
    </span>
  );
  const where = (
    <SearchPill
      icon={
        state.face ? (
          <Face className="size-[18px]" who={state.face} />
        ) : (
          <UserIcon className="size-[18px] shrink-0 text-hp-muted" />
        )
      }
      read={!!state.read}
      small={stacked}
    >
      {state.where}
    </SearchPill>
  );
  const divider = <span aria-hidden="true" className="h-6 w-px shrink-0 bg-hp-line" />;

  if (stacked) {
    return (
      <div className={cn("flex flex-col items-start gap-2.5", className)} data-discover-search="">
        <div className={cn(fieldShell, "flex h-12 w-full items-center gap-1")}>
          {query}
          {divider}
          <span className="flex min-w-0 max-w-[42%] shrink-0">{where}</span>
          {submit}
        </div>
        <span
          className={cn(
            "flex h-9 max-w-full items-center gap-1.5 px-1 font-medium text-[14px] text-hp-ink transition-colors duration-200 ease-out motion-reduce:transition-none",
            !state.read && "text-hp-muted",
          )}
        >
          <FlagIcon className="size-4 shrink-0 text-hp-muted" />
          <span className="truncate">{state.when}</span>
        </span>
      </div>
    );
  }

  return (
    <div className={cn(fieldShell, "flex h-12 min-w-0 items-center gap-1", className)} data-discover-search="">
      {query}
      {divider}
      <span className="flex w-52 min-w-0 shrink">{where}</span>
      {divider}
      <span className="flex w-44 min-w-0 shrink">
        <SearchPill icon={<FlagIcon className="size-[18px] shrink-0 text-hp-muted" />} read={!!state.read}>
          {state.when}
        </SearchPill>
      </span>
      {submit}
    </div>
  );
}
