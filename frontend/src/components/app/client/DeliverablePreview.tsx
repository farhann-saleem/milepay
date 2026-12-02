// A thumbnail of submitted work, drawn per work type (the brief's table): before release the
// client only ever sees a protected version (watermark, low-res blur, "not approved yet" banner, blurred
// pages); after release the watermark lifts and the original is unlocked. Pure CSS drawings in
// theme tokens, so it works offline, in light and dark, and needs no real files.
import { cn } from "@/lib/cn";
import { WORK_TYPES } from "@/lib/milepay/constants";
import type { Deliverable, WorkType } from "@/lib/milepay/types";
import { LockIcon, UnlockIcon } from "../icons";

const FADE =
  "transition-[filter,opacity] duration-600 ease-hp motion-reduce:transition-none";

/** The repeated diagonal "MilePay · not approved yet" mark. Decorative. */
function Watermark({ shown, dark }: { shown: boolean; dark?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        FADE,
        shown ? "opacity-100" : "opacity-0",
      )}
    >
      <div className="absolute top-1/2 left-1/2 grid w-[220%] -translate-x-1/2 -translate-y-1/2 -rotate-[24deg] gap-5">
        {Array.from({ length: 7 }, (_, i) => (
          <p
            className={cn(
              "m-0 text-[11px] leading-none font-semibold tracking-[0.08em] whitespace-nowrap uppercase select-none",
              dark ? "text-white/30" : "text-hp-ink/[0.16]",
              i % 2 && "translate-x-10",
            )}
            key={i}
          >
            {"MilePay · not approved yet · ".repeat(6)}
          </p>
        ))}
      </div>
    </div>
  );
}

function Video({
  d,
  locked,
}: {
  d?: Extract<Deliverable, { kind: "video" }>;
  locked: boolean;
}) {
  return (
    <div className="absolute inset-0 bg-[#141414]">
      <div className={cn("absolute inset-0", FADE, locked && "blur-[1.5px]")}>
        <div className="absolute inset-x-0 top-0 h-3/5 bg-[linear-gradient(180deg,#2b2b2b,#1c1c1c)]" />
        <div className="absolute top-[22%] left-[14%] h-[34%] w-[26%] rounded-[4px] bg-[#3a3a3a]" />
        <div className="absolute top-[30%] left-[48%] h-[18%] w-[34%] rounded-[3px] bg-[#333]" />
      </div>
      <span className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-[70%] place-items-center rounded-full bg-white/90 text-[#141414]">
        <svg
          aria-hidden="true"
          className="ml-0.5 size-3.5"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M7 4.5v15l13-7.5z" />
        </svg>
      </span>
      <div className="absolute inset-x-2.5 bottom-2 grid gap-1.5">
        <span className="h-[3px] overflow-hidden rounded-full bg-white/20">
          <span className="block h-full w-1/3 rounded-full bg-[#e8602a]" />
        </span>
        <span className="flex justify-between text-[10px] leading-3 text-white/80 tabular-nums">
          <span>{locked ? "720p preview" : "Master"}</span>
          <span>{d?.duration ?? "04:12"}</span>
        </span>
      </div>
      <Watermark dark shown={locked} />
    </div>
  );
}

function Design({ locked }: { locked: boolean }) {
  return (
    <div className="absolute inset-0 grid grid-cols-3 gap-1.5 bg-hp-plate p-2">
      {[0, 1, 2].map((i) => (
        <div
          className={cn(
            "relative overflow-hidden rounded-[6px] bg-hp-raised shadow-hp-raised",
            FADE,
            locked && "blur-[2px]",
          )}
          key={i}
        >
          <span className="absolute inset-x-2 top-2 h-1.5 rounded-full bg-hp-ink/20" />
          <span
            className={cn(
              "absolute left-2 rounded-[4px]",
              i === 1
                ? "top-5 size-7 rounded-full bg-[#cc4510]/70"
                : "top-5 h-7 w-[calc(100%-16px)] bg-hp-ink/[0.12]",
            )}
          />
          <span className="absolute inset-x-2 bottom-5 h-1 rounded-full bg-hp-ink/15" />
          <span className="absolute bottom-2.5 left-2 h-1 w-1/2 rounded-full bg-hp-ink/10" />
        </div>
      ))}
      <Watermark shown={locked} />
    </div>
  );
}

function Doc({
  d,
  locked,
}: {
  d?: Extract<Deliverable, { kind: "writer" }>;
  locked: boolean;
}) {
  return (
    <div className="absolute inset-0 bg-hp-plate px-4 pt-3">
      <div className="h-full rounded-t-[6px] bg-hp-raised px-3 pt-2.5 shadow-hp-raised">
        <p className="m-0 line-clamp-2 text-[9px] leading-3 text-hp-body">
          {d?.excerpt ||
            "Chapter one. The first part of the document stays readable so you can judge tone and quality before you pay."}
        </p>
        <div
          className={cn("mt-1.5 grid gap-1.5", FADE, locked && "blur-[2.5px]")}
        >
          {[92, 100, 84, 96, 70, 88].map((w, i) => (
            <span
              className="h-1 rounded-full bg-hp-ink/20"
              key={i}
              style={{ width: `${w}%` }}
            />
          ))}
        </div>
      </div>
      <Watermark shown={locked} />
    </div>
  );
}

function Site({
  d,
  locked,
}: {
  d?: Extract<Deliverable, { kind: "developer" }>;
  locked: boolean;
}) {
  const host = d?.stagingUrl.replace(/^https?:\/\//, "") ?? "staging.example";
  return (
    <div className="absolute inset-0 bg-hp-plate p-2">
      <div className="flex h-full flex-col overflow-hidden rounded-[6px] bg-hp-raised shadow-hp-raised">
        <div className="flex h-4 shrink-0 items-center gap-1 border-b border-hp-line px-1.5">
          <span className="size-1 rounded-full bg-hp-ink/25" />
          <span className="size-1 rounded-full bg-hp-ink/25" />
          <span className="ml-1 truncate text-[8px] leading-none text-hp-muted">
            {host}
          </span>
        </div>
        <div
          className={cn(
            "bg-[#cc4510] text-center text-[8px] leading-3 font-semibold text-white",
            FADE,
            locked ? "opacity-100" : "h-0 opacity-0",
          )}
        >
          MilePay · not approved yet
        </div>
        <div className="grid flex-1 grid-cols-[1fr_2.2fr] gap-1.5 p-1.5">
          <div className="grid content-start gap-1">
            {[80, 60, 70, 50].map((w, i) => (
              <span
                className="h-1 rounded-full bg-hp-ink/15"
                key={i}
                style={{ width: `${w}%` }}
              />
            ))}
          </div>
          <div className="grid grid-rows-[auto_1fr] gap-1">
            <span className="h-1.5 w-2/3 rounded-full bg-hp-ink/25" />
            <div className="grid grid-cols-3 gap-1">
              {[0, 1, 2].map((i) => (
                <span className="rounded-[3px] bg-hp-ink/[0.08]" key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <Watermark shown={locked} />
    </div>
  );
}

function Campaign({ locked }: { locked: boolean }) {
  return (
    <div className="absolute inset-0 grid grid-cols-[1fr_1fr_1.2fr] gap-1.5 bg-hp-plate p-2">
      {["#3b3b3b", "#cc4510"].map((c, i) => (
        <div
          className={cn(
            "relative overflow-hidden rounded-[6px]",
            FADE,
            locked && "blur-[2px]",
          )}
          key={i}
          style={{ background: c }}
        >
          <span className="absolute inset-x-2 bottom-2 h-1.5 rounded-full bg-white/60" />
          <span className="absolute top-2 left-2 size-3 rounded-full bg-white/50" />
        </div>
      ))}
      <div className="flex items-end gap-1 rounded-[6px] bg-hp-raised p-2 shadow-hp-raised">
        {[40, 65, 50, 85, 70].map((h, i) => (
          <span
            className="flex-1 rounded-t-[2px] bg-hp-ink/25"
            key={i}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <Watermark shown={locked} />
    </div>
  );
}

const PHOTO_TONES = [
  "#5b5148",
  "#8a7a68",
  "#3f4a4f",
  "#a3907a",
  "#6b6157",
  "#2f3437",
];

function Gallery({ locked }: { locked: boolean }) {
  return (
    <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-1 bg-hp-plate p-2">
      {PHOTO_TONES.map((c, i) => (
        <span
          className={cn("rounded-[4px]", FADE, locked && "blur-[2px]")}
          key={i}
          style={{
            background: `linear-gradient(${140 + i * 20}deg, ${c}, ${PHOTO_TONES[(i + 2) % 6]})`,
          }}
        />
      ))}
      <Watermark shown={locked} />
    </div>
  );
}

/**
 * The work-type thumbnail. `locked` (before release) shows the protected preview; once released
 * the watermark and blur fade out (600ms, instant with reduced motion).
 */
export function DeliverablePreview({
  workType,
  deliverable,
  locked,
  className,
}: {
  workType: WorkType;
  deliverable?: Deliverable;
  locked: boolean;
  className?: string;
}) {
  const d = deliverable?.kind === workType ? deliverable : undefined;
  return (
    <div
      aria-label={`${WORK_TYPES[workType].label}: ${locked ? `protected preview (${WORK_TYPES[workType].preview.replace("unpaid", "not approved yet").toLowerCase()})` : "original unlocked"}`}
      className={cn(
        "relative aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-hp-plate shadow-[inset_0_0_0_1px_var(--color-hp-line-2)]",
        className,
      )}
      role="img"
    >
      {workType === "video" ? (
        <Video
          d={d as Extract<Deliverable, { kind: "video" }> | undefined}
          locked={locked}
        />
      ) : null}
      {workType === "designer" ? <Design locked={locked} /> : null}
      {workType === "writer" ? (
        <Doc
          d={d as Extract<Deliverable, { kind: "writer" }> | undefined}
          locked={locked}
        />
      ) : null}
      {workType === "developer" ? (
        <Site
          d={d as Extract<Deliverable, { kind: "developer" }> | undefined}
          locked={locked}
        />
      ) : null}
      {workType === "marketer" ? <Campaign locked={locked} /> : null}
      {workType === "photographer" ? <Gallery locked={locked} /> : null}
    </div>
  );
}

/** One plain line under a preview: "Protected preview · watermarked 720p" / "Original unlocked". */
export function PreviewCaption({
  workType,
  locked,
  className,
}: {
  workType: WorkType;
  locked: boolean;
  className?: string;
}) {
  const Icon = locked ? LockIcon : UnlockIcon;
  return (
    <p
      className={cn(
        "m-0 flex items-start gap-1.5 text-[12px] leading-4 text-hp-muted",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-px size-3 shrink-0",
          !locked && "text-success-foreground",
        )}
        strokeWidth={2.25}
      />
      <span>
        {locked ? "Protected preview" : `Unlocked: ${WORK_TYPES[workType].unlocks.toLowerCase()}`}
      </span>
    </p>
  );
}
