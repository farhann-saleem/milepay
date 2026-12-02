"use client";

// The freelancer's submission form, one shape per work type (URL / file name / notes…).
// Prefilled with a plausible submission so the demo is one click; validated inline; sent
// through actions.submit(), so the engine still decides (403/409/423 come back inline).
import { useState, type FormEvent } from "react";
import { defaultDeliverable } from "@/lib/milepay/engine";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import { actions } from "@/lib/milepay/store";
import type { ApiResult, Deliverable, WorkType } from "@/lib/milepay/types";
import { Button } from "../Button";
import { Field, Input, Textarea } from "../Field";
import { UploadIcon } from "../icons";

type Values = Record<string, string>;
type FieldSpec = { key: string; label: string; hint?: string; area?: boolean; optional?: boolean; type?: "url" | "number" | "duration" | "list"; placeholder?: string };

const FIELDS: Record<WorkType, FieldSpec[]> = {
  developer: [
    { key: "repo", label: "Repository", placeholder: "owner/repo" },
    { key: "branch", label: "Branch", placeholder: "release/v1" },
    { key: "stagingUrl", label: "Staging URL", type: "url", hint: "The client sees it behind a “MilePay · not approved yet” banner." },
    { key: "notes", label: "Release notes", area: true, optional: true },
    { key: "link", label: "Link to the work", type: "url", optional: true, placeholder: "https://drive.google.com/…", hint: "Google Drive, Dropbox, YouTube (unlisted), Frame.io, Figma… The client gets this link only after the money is released." },
  ],
  designer: [
    { key: "file", label: "Figma file", placeholder: "brand_refresh.fig" },
    { key: "exports", label: "Exports", area: true, type: "list", hint: "One file per line. The client sees small watermarked copies." },
    { key: "link", label: "Link to the work", type: "url", optional: true, placeholder: "https://drive.google.com/…", hint: "Google Drive, Dropbox, YouTube (unlisted), Frame.io, Figma… The client gets this link only after the money is released." },
  ],
  writer: [
    { key: "document", label: "Document", placeholder: "article_v1.docx" },
    { key: "words", label: "Word count", type: "number" },
    { key: "excerpt", label: "Opening paragraph", area: true, optional: true, hint: "Readable in the preview; the rest is blurred until release." },
    { key: "link", label: "Link to the work", type: "url", optional: true, placeholder: "https://drive.google.com/…", hint: "Google Drive, Dropbox, YouTube (unlisted), Frame.io, Figma… The client gets this link only after the money is released." },
  ],
  video: [
    { key: "file", label: "Video file", placeholder: "final_cut_v3.mp4" },
    { key: "duration", label: "Duration", type: "duration", placeholder: "04:12", hint: "mm:ss. The client gets a watermarked preview player." },
    { key: "link", label: "Link to the work", type: "url", optional: true, placeholder: "https://drive.google.com/…", hint: "Google Drive, Dropbox, YouTube (unlisted), Frame.io, Figma… The client gets this link only after the money is released." },
  ],
  marketer: [
    { key: "report", label: "Campaign report", placeholder: "campaign_report.pdf" },
    { key: "creatives", label: "Creatives", area: true, type: "list", hint: "One file per line." },
    { key: "summary", label: "Summary for the client", area: true, hint: "The client sees this summary; the full report unlocks on release." },
    { key: "link", label: "Link to the work", type: "url", optional: true, placeholder: "https://drive.google.com/…", hint: "Google Drive, Dropbox, YouTube (unlisted), Frame.io, Figma… The client gets this link only after the money is released." },
  ],
  photographer: [
    { key: "gallery", label: "Gallery name" },
    { key: "photos", label: "Number of photos", type: "number", hint: "The client sees a small watermarked preview of the gallery." },
    { key: "link", label: "Link to the work", type: "url", optional: true, placeholder: "https://drive.google.com/…", hint: "Google Drive, Dropbox, YouTube (unlisted), Frame.io, Figma… The client gets this link only after the money is released." },
  ],
};

function initialValues(kind: WorkType, version: number, title: string): Values {
  const base = defaultDeliverable(kind, version, title) as Record<string, unknown>;
  const out: Values = {};
  for (const f of FIELDS[kind]) {
    const v = base[f.key];
    out[f.key] = Array.isArray(v) ? v.join("\n") : v === undefined ? "" : String(v);
  }
  if (kind === "developer") out.notes = "";
  return out;
}

function validate(kind: WorkType, v: Values): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of FIELDS[kind]) {
    const raw = (v[f.key] ?? "").trim();
    if (!raw) {
      if (!f.optional) errors[f.key] = `Add the ${f.label.toLowerCase()}`;
      continue;
    }
    if (f.type === "url" && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(raw)) errors[f.key] = "Use a full link, like https://staging.example.com";
    if (f.type === "number" && !(Number.isInteger(Number(raw)) && Number(raw) > 0)) errors[f.key] = "Use a whole number above 0";
    if (f.type === "duration" && !/^\d{1,3}:[0-5]\d$/.test(raw)) errors[f.key] = "Use mm:ss, like 04:12";
    if (f.type === "list" && !raw.split("\n").some((x) => x.trim())) errors[f.key] = "Add at least one file";
  }
  return errors;
}

function toDeliverable(kind: WorkType, v: Values): Deliverable {
  const link = (v.link ?? "").trim();
  const d = toDeliverableFields(kind, v);
  return link ? { ...d, link } : d;
}

function toDeliverableFields(kind: WorkType, v: Values): Deliverable {
  const s = (k: string) => (v[k] ?? "").trim();
  const list = (k: string) => s(k).split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  switch (kind) {
    case "developer":
      return { kind, repo: s("repo"), branch: s("branch"), stagingUrl: s("stagingUrl"), notes: s("notes") };
    case "designer":
      return { kind, file: s("file"), exports: list("exports") };
    case "writer":
      return { kind, document: s("document"), words: Number(s("words")), excerpt: s("excerpt") };
    case "video":
      return { kind, file: s("file"), duration: s("duration") };
    case "marketer":
      return { kind, report: s("report"), creatives: list("creatives"), summary: s("summary") };
    case "photographer":
      return { kind, gallery: s("gallery"), photos: Number(s("photos")) };
  }
}

export function SubmitForm({ d, onResult }: { d: MilestoneDetail; onResult: (r: ApiResult) => void }) {
  const kind = d.workType;
  const next = d.milestone.version + 1;
  const [values, setValues] = useState<Values>(() => initialValues(kind, next, d.milestone.title));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validate(kind, values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = FIELDS[kind].find((f) => errs[f.key]);
      if (first) (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[data-field="${first.key}"]`)?.focus();
      return;
    }
    setBusy(true);
    onResult(actions.submit(d.milestone.id, toDeliverable(kind, values)));
    setBusy(false);
  };

  return (
    <form className="grid gap-4" noValidate onSubmit={submit}>
      {FIELDS[kind].map((f) => (
        <Field error={errors[f.key]} hint={f.hint} key={f.key} label={f.label} optional={f.optional}>
          {(p) => {
            const props = {
              ...p,
              "data-field": f.key,
              value: values[f.key] ?? "",
              placeholder: f.placeholder,
              onChange: (e: { target: { value: string } }) => {
                setValues((v) => ({ ...v, [f.key]: e.target.value }));
                if (errors[f.key]) setErrors((x) => ({ ...x, [f.key]: "" }));
              },
            };
            return f.area ? (
              <Textarea {...props} className="min-h-20" rows={3} />
            ) : (
              <Input
                {...props}
                autoComplete="off"
                className={f.type === "url" || f.key === "repo" || f.key === "branch" ? "font-mono text-[13px]" : undefined}
                inputMode={f.type === "number" ? "numeric" : undefined}
                type={f.type === "url" ? "url" : "text"}
              />
            );
          }}
        </Field>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Button loading={busy} tone="blue" type="submit">
          <UploadIcon />
          Submit version {next}
        </Button>
      </div>
    </form>
  );
}
