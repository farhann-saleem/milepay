"use client";

// The deliverable, previewed for its work type (docs/app-brief.md table). Until release the
// client sees a protected preview; on release the protection lifts with one animation
// (watermark drops, blur clears, "unpaid" banner collapses) and the originals unlock.
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { WORK_TYPES } from "@/lib/milepay/constants";
import { defaultDeliverable } from "@/lib/milepay/engine";
import { formatDateTime, formatNumber } from "@/lib/milepay/format";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import type { Deliverable } from "@/lib/milepay/types";
import { Button } from "../Button";
import { Card, Panel } from "../Card";
import { EmptyState } from "../EmptyState";
import { FileIcon, LockIcon, UnlockIcon, UploadIcon } from "../icons";
import { DownloadIcon, FolderIcon, GitBranchIcon, ImageIcon, PauseIcon, PlayIcon } from "./icons";
import { blurUntil, Collapse, FILM, lowerFirst, ProtectedImage, useJustUnlocked, Watermark } from "./protect";

type Of<K extends Deliverable["kind"]> = Extract<Deliverable, { kind: K }>;

interface PreviewProps<K extends Deliverable["kind"]> {
  d: MilestoneDetail;
  item: Of<K>;
  locked: boolean;
}

/** The submitted work, or null if nothing was submitted yet. Falls back to the engine's default shape. */
function deliverableOf(d: MilestoneDetail): Deliverable | null {
  const m = d.milestone;
  if (!m.version && !m.deliverable) return null;
  const base = defaultDeliverable(d.workType, Math.max(1, m.version), m.title);
  return m.deliverable && m.deliverable.kind === d.workType ? ({ ...base, ...m.deliverable } as Deliverable) : base;
}

export function DeliverablePreview({ d }: { d: MilestoneDetail }) {
  const item = deliverableOf(d);
  const locked = d.locked;
  const just = useJustUnlocked(locked);
  const clientName = d.client?.name ?? "the client";

  return (
    <Panel
      action={
        item ? (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-[13px] leading-5 font-medium whitespace-nowrap transition-colors duration-300",
              locked ? "text-hp-ink" : "text-success-foreground",
            )}
          >
            {locked ? <LockIcon className="size-3.5" strokeWidth={2.25} /> : <UnlockIcon className="size-3.5" strokeWidth={2.25} />}
            {locked ? "Protected preview" : "Original unlocked"}
          </span>
        ) : null
      }
      id="deliverable"
      title="Deliverable"
    >
      {!item ? (
        <Card className="grid" variant="inset">
          <EmptyState
            body={
              d.side === "freelancer"
                ? `${clientName} sees a protected preview until they approve.`
                : `You'll see a protected preview here first.`
            }
            icon={<UploadIcon />}
            title="Nothing submitted yet"
          />
        </Card>
      ) : (
        <div className="grid gap-4">
          <MetaLine d={d} item={item} />
          {just ? (
            <p
              className="m-0 flex items-center gap-2 text-[14px] leading-5 font-medium text-success-foreground animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
              role="status"
            >
              <UnlockIcon className="size-4" />
              Released. The original is unlocked.
            </p>
          ) : null}
          {d.side === "freelancer" && locked ? (
            <p className="m-0 text-[13px] leading-5 text-hp-muted">
              {clientName} sees this until they approve.
            </p>
          ) : null}
          <div className="min-w-0">
            {item.kind === "developer" && <DeveloperPreview d={d} item={item} locked={locked} />}
            {item.kind === "designer" && <DesignerPreview d={d} item={item} locked={locked} />}
            {item.kind === "writer" && <WriterPreview d={d} item={item} locked={locked} />}
            {item.kind === "video" && <VideoPreview d={d} item={item} locked={locked} />}
            {item.kind === "marketer" && <MarketerPreview d={d} item={item} locked={locked} />}
            {item.kind === "photographer" && <PhotographerPreview d={d} item={item} locked={locked} />}
          </div>
          <Originals d={d} item={item} locked={locked} />
        </div>
      )}
    </Panel>
  );
}

function MetaLine({ d, item }: { d: MilestoneDetail; item: Deliverable }) {
  const m = d.milestone;
  return (
    <p className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5 text-hp-muted">
      <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-hp-ink">
        <FileIcon className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate">{labelOf(item)}</span>
      </span>
      <span aria-hidden="true">·</span>
      <span className="tabular-nums">Version {Math.max(1, m.version)}</span>
      {m.submittedAt ? (
        <>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Submitted {formatDateTime(m.submittedAt)}</span>
        </>
      ) : null}
    </p>
  );
}

const labelOf = (item: Deliverable) =>
  item.kind === "developer" ? `${item.repo}@${item.branch}` : item.kind === "writer" ? item.document : item.kind === "marketer" ? item.report : item.kind === "photographer" ? item.gallery : item.file;

/* ------------------------------------------------------------- originals */

function Originals({ d, item, locked }: { d: MilestoneDetail; item: Deliverable; locked: boolean }) {
  const [asked, setAsked] = useState(false);
  const client = d.client?.name ?? "the client";
  const files: { name: string; detail: string }[] = (() => {
    switch (item.kind) {
      case "developer":
        return [
          { name: `Repo transfer: ${item.repo}`, detail: `Ownership moves to ${client}` },
          { name: "Production handover", detail: `Deploy keys, env and runbook for ${item.branch}` },
        ];
      case "designer":
        return [
          { name: item.file, detail: "Source file" },
          { name: `${item.exports.length} exports`, detail: "Full resolution, no watermark" },
        ];
      case "writer":
        return [
          { name: item.document, detail: `${formatNumber(item.words)} words, editable` },
          { name: item.document.replace(/\.[a-z]+$/i, "") + ".pdf", detail: "PDF ready to print" },
        ];
      case "video":
        return [{ name: item.file.replace(/(\.[a-z0-9]+)$/i, "_master$1"), detail: `Clean master · ${item.duration}` }];
      case "marketer":
        return [
          { name: item.report, detail: "Full campaign report" },
          { name: `${item.creatives.length} source creatives`, detail: "Layered files, no watermark" },
        ];
      case "photographer":
        return [{ name: `${item.gallery} · full size`, detail: `${formatNumber(item.photos)} photos, original size` }];
    }
  })();

  const link = item.link && /^https?:\/\//i.test(item.link) ? item.link : null;
  const linkRow = link ? (
    <a
      className="flex min-w-0 items-center gap-3 rounded-[12px] border border-(--u-line) bg-(--u-plate) px-3 py-2.5 text-[14px] leading-5 text-hp-ink no-underline hover:bg-(--u-hover)"
      href={link}
      rel="noopener noreferrer nofollow"
      target="_blank"
    >
      <UnlockIcon className="size-4 shrink-0 text-success-foreground" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">Link to the work</span>
        <span className="block truncate text-[13px] text-hp-muted">{link}</span>
      </span>
      <span className="shrink-0 text-[13px] font-medium">Open</span>
    </a>
  ) : null;

  // Freelancer's own view while the money is still locked: their link, and who can't see it yet.
  if (locked && d.side === "freelancer" && link)
    return (
      <p className="m-0 flex min-w-0 items-start gap-2 rounded-[12px] border border-(--u-line) bg-(--u-plate) px-3 py-2.5 text-[13px] leading-5 text-hp-body">
        <LockIcon className="mt-0.5 size-3.5 shrink-0 text-hp-ink" strokeWidth={2.25} />
        <span className="min-w-0">
          <span className="font-medium text-hp-ink">Your link</span> is hidden from {client} until release:{" "}
          <a className="break-all text-hp-ink underline" href={link} rel="noopener noreferrer nofollow" target="_blank">{link}</a>
        </span>
      </p>
    );

  // The video player already says "Downloads unlock on release."
  if (locked && item.kind === "video") return null;
  if (locked)
    return (
      <p className="m-0 flex items-start gap-2 rounded-[12px] border border-(--u-line) bg-(--u-plate) px-3 py-2.5 text-[13px] leading-5 text-hp-body">
        <LockIcon className="mt-0.5 size-3.5 shrink-0 text-hp-ink" strokeWidth={2.25} />
        <span>
          <span className="font-medium text-hp-ink">Unlocks on release:</span> {lowerFirst(WORK_TYPES[d.workType].unlocks)}.
        </span>
      </p>
    );

  return (
    <div className="grid gap-2 animate-in fade-in duration-500 motion-reduce:animate-none">
      {linkRow}
      <ul className="m-0 grid list-none gap-0 p-0">
        {files.map((f) => (
          <li className="flex min-w-0 items-center gap-3 border-b border-(--u-line) py-2.5 last:border-b-0" key={f.name}>
            <UnlockIcon className="size-4 shrink-0 text-success-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] leading-5 font-medium text-hp-ink">{f.name}</span>
              <span className="block truncate text-[13px] leading-5 text-hp-muted">{f.detail}</span>
            </span>
            <Button onClick={() => setAsked(true)} size="sm" tone="gray">
              <DownloadIcon />
              Get original
            </Button>
          </li>
        ))}
      </ul>
      {asked ? (
        <p className="m-0 text-[13px] leading-5 text-hp-muted" role="status">
          Demo: no real files are stored here.
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------- developer */

function DeveloperPreview({ d, item, locked }: PreviewProps<"developer">) {
  const client = d.client?.name ?? "Client";
  const url = item.stagingUrl.replace(/^https?:\/\//, "");
  const files: [string, string, boolean][] = [
    [".github/workflows", "CI: lint, test, preview deploy", true],
    ["src/app", item.notes || "Release notes", true],
    ["src/components", "Shared UI", true],
    ["prisma/schema.prisma", "Data model", false],
    ["README.md", "Setup and runbook", false],
  ];
  return (
    <div className="grid gap-4">
      {/* staging site in a browser frame */}
      <div className="@container overflow-hidden rounded-[12px] bg-hp-raised shadow-[0_0_0_1px_var(--color-hp-line-2),0_16px_40px_-24px_rgb(0_0_0/0.35)]">
        <div className="flex h-10 items-center gap-3 border-b border-(--u-line) bg-hp-plate px-3">
          <span aria-hidden="true" className="flex shrink-0 gap-1.5">
            <span className="size-2.5 rounded-full bg-hp-mac-close" />
            <span className="size-2.5 rounded-full bg-hp-mac-minimize" />
            <span className="size-2.5 rounded-full bg-hp-mac-zoom" />
          </span>
          <span className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-[8px] bg-hp-tint/[0.06] px-2.5 text-[12px] leading-4 text-hp-ink">
            <LockIcon className="size-3 shrink-0 text-hp-muted" />
            <span className="min-w-0 truncate font-mono">{url}</span>
          </span>
        </div>
        <Collapse open={locked}>
          <div className="flex items-center justify-center gap-2 bg-hp-ink px-3 py-2 text-center text-[12px] leading-4 font-medium text-hp-on-ink">
            <LockIcon className="size-3.5 shrink-0" strokeWidth={2.25} />
            <span>
              MilePay · not approved yet
            </span>
          </div>
        </Collapse>
        <div className="relative">
          <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-4 p-5 @max-[520px]:grid-cols-1">
            <div className="grid content-center gap-3">
              <span className="text-[12px] leading-4 font-semibold tracking-[0.08em] text-hp-muted uppercase">{client}</span>
              <p className="m-0 font-display text-[24px] leading-7 font-semibold text-hp-ink @max-[520px]:text-[20px]">{d.milestone.title}</p>
              <p className="m-0 text-[13px] leading-5 text-hp-body">{item.notes || "Staging build for review."}</p>
              <div className="flex gap-2">
                <span className="h-8 w-24 rounded-[8px] bg-hp-ink" />
                <span className="h-8 w-20 rounded-[8px] bg-hp-tint/[0.08]" />
              </div>
            </div>
            <ProtectedImage alt="Staging site hero image" className="aspect-[4/3]" locked={locked} src={FILM.studioDesk} />
          </div>
          <div className="grid grid-cols-3 gap-3 px-5 pb-5">
            {[0, 1, 2].map((i) => (
              <span className="grid gap-1.5 rounded-[10px] bg-hp-plate p-3" key={i}>
                <span className="h-2 w-2/3 rounded-full bg-hp-tint/[0.14]" />
                <span className="h-2 w-full rounded-full bg-hp-tint/[0.07]" />
                <span className="h-2 w-4/5 rounded-full bg-hp-tint/[0.07]" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* read-only repo view */}
      <Card className="grid gap-0 overflow-hidden" variant="inset">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-(--u-line)-2 px-3 py-2.5">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] leading-5 font-medium text-hp-ink">
            <FolderIcon className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate font-mono">{item.repo}</span>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] leading-5 text-hp-muted">
            <GitBranchIcon className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate font-mono">{item.branch}</span>
          </span>
          <span className={cn("ml-auto inline-flex items-center gap-1.5 text-[13px] leading-5 font-medium", locked ? "text-hp-ink" : "text-success-foreground")}>
            {locked ? <LockIcon className="size-3.5" /> : <UnlockIcon className="size-3.5" />}
            {locked ? "View only" : `Transferred to ${client}`}
          </span>
        </div>
        <ul className="m-0 list-none p-0">
          {files.map(([path, note, dir]) => (
            <li className="flex min-w-0 items-center gap-3 border-b border-(--u-line)-2 px-3 py-2 text-[13px] leading-5 last:border-b-0" key={path}>
              {dir ? <FolderIcon className="size-3.5 shrink-0 text-hp-muted" /> : <FileIcon className="size-3.5 shrink-0 text-hp-muted" />}
              <span className="w-[42%] min-w-0 shrink-0 truncate font-mono text-hp-ink">{path}</span>
              <span className="min-w-0 flex-1 truncate text-hp-muted">{note}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* -------------------------------------------------------------- designer */

function DesignerPreview({ item, locked }: PreviewProps<"designer">) {
  const pics = [FILM.designerTablet, FILM.studioDesk, FILM.deskAbove, FILM.contractReview];
  const shown = item.exports.slice(0, 4);
  return (
    <div className="grid gap-3">
      <p className="m-0 flex min-w-0 items-center gap-2 rounded-[12px] border border-(--u-line) bg-(--u-plate) px-3 py-2.5 text-[13px] leading-5">
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-hp-ink font-mono text-[11px] font-bold text-hp-on-ink">
          F
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-hp-ink">{item.file}</span>
          <span className="block text-hp-muted">Figma source · {locked ? "view only link, editing locked" : "edit access shared"}</span>
        </span>
      </p>
      <div className={cn("grid gap-3", shown.length > 2 ? "grid-cols-2" : "grid-cols-1")}>
        {shown.map((name, i) => (
          <ProtectedImage
            alt={`Export ${i + 1}: ${name}`}
            caption={`${name}${locked ? " · small preview" : " · full size"}`}
            className="aspect-[3/2]"
            key={name + i}
            locked={locked}
            src={pics[i % pics.length]!}
          />
        ))}
      </div>
      {item.exports.length > shown.length ? (
        <p className="m-0 text-[13px] leading-5 text-hp-muted tabular-nums">+{item.exports.length - shown.length} more exports</p>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- writer */

function WriterPreview({ d, item, locked }: PreviewProps<"writer">) {
  const client = d.client?.name ?? "the client";
  const paragraphs = [
    item.excerpt ||
      `${d.milestone.title}. This draft follows the brief agreed on contract #${d.contract.no}: plain words, short sentences and one clear idea per section, written for ${client}'s readers.`,
    "The opening section names the reader's problem before any product is mentioned. Every claim is backed by a source in the appendix, and each heading can be read on its own as a summary of the section below it.",
    "Section two walks through the three options the reader has today, what each one costs in time and money, and where each one breaks down. A comparison table closes the section.",
    "Section three makes the case for the recommended approach, with two short case studies and the questions a sceptical reader is likely to ask, answered in order.",
    "The closing section turns the argument into next steps: what to do this week, what to measure, and when to come back to the decision. A glossary and the full source list follow.",
  ];
  const readable = 2;
  return (
    <div className="grid gap-3">
      <p className="m-0 flex min-w-0 items-center gap-3 text-[13px] leading-5">
        <img alt="" className="size-10 shrink-0 rounded-[8px] object-cover" decoding="async" loading="lazy" src={FILM.writerNotebook} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-hp-ink">{item.document}</span>
          <span className="block text-hp-muted tabular-nums">
            {formatNumber(item.words)} words · {locked ? `first ${readable} paragraphs readable` : "full text"}
          </span>
        </span>
      </p>
      <article className="relative overflow-hidden rounded-[12px] bg-hp-raised px-8 py-7 shadow-[0_0_0_1px_var(--color-hp-line-2),0_16px_40px_-28px_rgb(0_0_0/0.35)] max-tablet:px-5 max-tablet:py-5">
        <h3 className="m-0 font-display text-[20px] leading-7 font-semibold text-hp-ink">{d.milestone.title}</h3>
        <p className="m-0 mt-1 text-[12px] leading-4 text-hp-muted">
          Draft for {client} · version {Math.max(1, d.milestone.version)}
        </p>
        <div className="mt-4 grid gap-3 font-serif text-[15px] leading-6 text-hp-body">
          {paragraphs.map((p, i) => (
            <p aria-hidden={locked && i >= readable ? true : undefined} className={cn("m-0", i >= readable && blurUntil(locked))} key={i}>
              {p}
            </p>
          ))}
        </div>
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-hp-raised to-transparent transition-opacity duration-700 ease-hp motion-reduce:transition-none",
            locked ? "opacity-100" : "opacity-0",
          )}
        />
        <Watermark show={locked} tone="ink" />
        {locked ? <p className="sr-only">The rest of the document is hidden until release.</p> : null}
      </article>
    </div>
  );
}

/* ----------------------------------------------------------------- video */

const secondsOf = (dur: string) => {
  const [mm, ss] = dur.split(":").map(Number);
  return Math.max(1, (mm || 0) * 60 + (ss || 0));
};
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function VideoPreview({ d, item, locked }: PreviewProps<"video">) {
  const total = secondsOf(item.duration);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const poster = /podcast/i.test(`${d.milestone.title} ${d.contract.title}`) ? FILM.podcastEditor : FILM.editorDesk;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setT((x) => {
        if (x + 1 >= total) {
          setPlaying(false);
          return total;
        }
        return x + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing, total]);

  const pct = (t / total) * 100;
  return (
    <div className="grid gap-3">
      <div className="relative aspect-video overflow-hidden rounded-[12px] bg-black">
        <img
          alt={`Still from ${item.file}`}
          className={cn(
            "absolute inset-0 size-full object-cover transition-[filter,scale] duration-700 ease-hp motion-reduce:transition-none",
            locked ? "scale-[1.03] blur-[2px] brightness-90 saturate-[0.7]" : "scale-100 blur-0 brightness-100",
          )}
          decoding="async"
          loading="lazy"
          src={poster}
        />
        <Watermark show={locked} />
        <button
          aria-label={playing ? "Pause preview" : "Play preview"}
          className="absolute top-1/2 left-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-black shadow-lg transition-[scale,background-color] duration-150 ease-out hover:scale-105 hover:bg-white focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none motion-reduce:transition-none"
          onClick={() => {
            if (t >= total) setT(0);
            setPlaying((p) => !p);
          }}
          type="button"
        >
          {playing ? <PauseIcon className="size-5" fill="currentColor" strokeWidth={0} /> : <PlayIcon className="ml-0.5 size-5" fill="currentColor" strokeWidth={0} />}
        </button>
        <div className="absolute inset-x-0 bottom-0 grid gap-2 bg-linear-to-t from-black/80 to-transparent px-3 pt-8 pb-3 text-white">
          <div
            aria-label="Playback position"
            aria-valuemax={total}
            aria-valuemin={0}
            aria-valuenow={Math.round(t)}
            aria-valuetext={`${clock(t)} of ${clock(total)}`}
            className="h-1 overflow-hidden rounded-full bg-white/30"
            role="progressbar"
          >
            <div className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear motion-reduce:transition-none" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center justify-between gap-3 text-[12px] leading-4 font-medium">
            <span className="font-mono tabular-nums">
              {clock(t)} / {clock(total)}
            </span>
            <span className="min-w-0 truncate">{locked ? "720p preview · watermarked" : "4K master · clean"}</span>
          </div>
        </div>
      </div>
      <p className="m-0 text-[13px] leading-5 text-hp-muted">
        {locked ? "Downloads unlock on release." : "The clean master is unlocked."}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------- marketer */

function MarketerPreview({ d, item, locked }: PreviewProps<"marketer">) {
  const pics = [FILM.handsPhone, FILM.clientPhone, FILM.walkingTall];
  const creatives = item.creatives.slice(0, 3);
  const summary =
    item.summary ||
    `${d.milestone.title}: 14 days across Instagram and Meta ads. Cost per lead fell 31% after week one; the carousel creative carried most of the conversions.`;
  const metrics: [string, string][] = [
    ["Reach", "412K"],
    ["Click rate", "2.8%"],
    ["Leads", "1,240"],
  ];
  const rows: [string, string, string, string][] = [
    ["Carousel · Eid offer", "184K", "3.4%", "PKR 82"],
    ["Reel · founder story", "131K", "2.6%", "PKR 104"],
    ["Static · price card", "97K", "1.9%", "PKR 131"],
  ];
  return (
    // minmax(0, 1fr): the report table below is 420px wide and scrolls; it must not widen the card
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className={cn("grid gap-3", creatives.length >= 3 ? "grid-cols-3 max-tablet:grid-cols-2" : "grid-cols-2")}>
        {creatives.map((name, i) => (
          <ProtectedImage
            alt={`Creative ${i + 1}: ${name}`}
            caption={name}
            className={cn(creatives.length >= 3 ? "aspect-[4/5]" : "aspect-[4/3]", i === 2 && "max-tablet:hidden")}
            key={name + i}
            locked={locked}
            src={pics[i % pics.length]!}
          />
        ))}
      </div>
      <Card className="grid gap-3 p-4" variant="inset">
        <p className="m-0 text-[13px] leading-5 font-medium text-hp-ink">Summary</p>
        <p className="m-0 text-[14px] leading-6 text-hp-body">{summary}</p>
        <dl className="m-0 grid grid-cols-3 gap-3">
          {metrics.map(([k, v]) => (
            <div className="min-w-0" key={k}>
              <dt className="truncate text-[12px] leading-4 text-hp-muted">{k}</dt>
              <dd className="m-0 font-display text-[20px] leading-7 font-semibold text-hp-ink tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <div className="relative">
        <p className="m-0 mb-2 text-[13px] leading-5 font-medium text-hp-ink">
          Full report{" "}
          <span className="font-normal text-hp-muted">· {item.report}{locked ? ", summary only until release" : ""}</span>
        </p>
        <div aria-hidden={locked ? true : undefined} className={cn("overflow-x-auto", blurUntil(locked))}>
          <table className="w-full min-w-[420px] border-collapse text-left text-[13px] leading-5 text-hp-ink">
            <thead>
              <tr className="border-b border-(--u-line) text-hp-muted">
                <th className="py-1.5 pr-3 font-normal">Creative</th>
                <th className="px-3 py-1.5 text-right font-normal">Reach</th>
                <th className="px-3 py-1.5 text-right font-normal">CTR</th>
                <th className="py-1.5 pl-3 text-right font-normal">Cost per lead</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr className="border-b border-(--u-line) last:border-b-0" key={r[0]}>
                  <td className="py-2 pr-3">{r[0]}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r[1]}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r[2]}</td>
                  <td className="py-2 pl-3 text-right tabular-nums">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- photographer */

function PhotographerPreview({ item, locked }: PreviewProps<"photographer">) {
  const pics = [FILM.photographerTall, FILM.studioDesk, FILM.agencyTeam, FILM.walkingTall, FILM.editorDesk, FILM.handsPhone];
  const tall = (src: string) => src === FILM.photographerTall || src === FILM.walkingTall;
  const more = Math.max(0, item.photos - pics.length);
  return (
    <div className="grid gap-3">
      <p className="m-0 flex min-w-0 items-center gap-2 text-[13px] leading-5 text-hp-muted">
        <ImageIcon className="size-3.5 shrink-0 text-hp-ink" />
        <span className="min-w-0 truncate">
          <span className="font-medium text-hp-ink">{item.gallery}</span> · {formatNumber(item.photos)} photos · {locked ? "small preview, watermarked" : "full resolution"}
        </span>
      </p>
      <div className="grid grid-flow-dense grid-cols-3 gap-2 max-tablet:grid-cols-2">
        {pics.map((src, i) => (
          <ProtectedImage
            alt={`Photo ${i + 1} from ${item.gallery}`}
            className={cn(tall(src) ? "row-span-2 aspect-[2/3]" : "aspect-[3/2]")}
            key={src}
            locked={locked}
            src={src}
          />
        ))}
        {more ? (
          <div className="grid aspect-[3/2] place-items-center rounded-[10px] border border-(--u-line) bg-(--u-plate) text-center">
            <span className="text-[13px] leading-5 text-hp-muted">
              <span className="block font-display text-[20px] leading-7 font-semibold text-hp-ink tabular-nums">+{formatNumber(more)}</span>
              more
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
