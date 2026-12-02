"use client";

// Role-specific actions for one milestone. Each control is shown only to the side the engine
// lets act (client: fund, approve, request revision, accept a quote; freelancer: submit, quote;
// both: dispute; the invited side: accept the contract). Every click still goes through the
// engine (actions.* → api()), whose answer is shown inline.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SCOPE_WORDS } from "@/lib/milepay/constants";
import { isNewScope } from "@/lib/milepay/engine";
import { formatPKR } from "@/lib/milepay/format";
import type { MilestoneDetail } from "@/lib/milepay/selectors";
import { actions, getSnapshot } from "@/lib/milepay/store";
import type { ApiResult } from "@/lib/milepay/types";
import { Button } from "../Button";
import { Panel } from "../Card";
import { Dialog, DialogClose } from "../Dialog";
import { Field, Textarea } from "../Field";
import { CircleCheckIcon, DashedCircleIcon, LockIcon, SnowflakeIcon, UnlockIcon } from "../icons";
import { U_LINK_BLUE } from "../kit/tokens";
import { WORK_COPY } from "../kit/workCopy";
import { ScaleIcon } from "./icons";
import { ApiNotice } from "./protect";
import { SubmitForm } from "./SubmitForm";

/** Where a milestone stands; a result is only shown while the milestone is still where the call left it. */
const standing = (state: string, disputed: boolean | undefined, version: number, contract: string) => `${state}:${!!disputed}:${version}:${contract}`;

export function ActionsPanel({ d }: { d: MilestoneDetail }) {
  const [notice, setNotice] = useState<{ result: ApiResult; at: string } | null>(null);
  const m = d.milestone;
  const c = d.contract;
  const now = standing(m.state, m.disputed, m.version, c.status);
  // Read the store right after the call (it updates synchronously) so our own move keeps its
  // answer, while a move made in another tab clears it.
  const setResult = (result: ApiResult) => {
    const db = getSnapshot().db;
    const fresh = db.milestones.find((x) => x.id === m.id);
    const contract = db.contracts.find((x) => x.id === c.id);
    setNotice({ result, at: fresh ? standing(fresh.state, fresh.disputed, fresh.version, contract?.status ?? "") : "gone" });
  };
  const result = notice && notice.at === now ? notice.result : null;
  const client = d.client?.name ?? "The client";
  const freelancer = d.freelancer?.name ?? "The freelancer";
  const other = d.counterparty?.name ?? (d.side === "client" ? freelancer : client);

  let title = "Next step";
  let body: ReactNode = null;

  if (c.status === "pending") {
    title = d.can.accept ? `Accept contract #${c.no}` : `Waiting for ${other} to accept`;
    body = d.can.accept ? (
      <div className="grid gap-3">
        <Line>Accept to start. Nothing is charged.</Line>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setResult(actions.acceptContract(c.id))} tone="blue">
            <CircleCheckIcon />
            Accept contract
          </Button>
          <Button onClick={() => setResult(actions.declineContract(c.id))} tone="gray">
            Decline
          </Button>
        </div>
      </div>
    ) : (
      <Line icon={<DashedCircleIcon />}>Nothing moves until they accept.</Line>
    );
  } else if (c.status === "declined") {
    title = "Contract declined";
    body = <Line>No money moved.</Line>;
  } else if (m.disputed) {
    title = "Dispute open · waiting for admin";
    body = (
      <Line icon={<SnowflakeIcon />} tone="danger">
        {formatPKR(m.amount)} stays frozen until an admin resolves it.
      </Line>
    );
  } else if (d.side === "client") {
    if (m.state === "draft") {
      const cr = m.fromCr;
      title = cr ? "Accept this quote" : "Fund this milestone";
      body = (
        <div className="grid gap-3">
          <Line icon={<LockIcon />}>
            {cr ? `${freelancer} priced your change request.` : `${freelancer} starts once the money is locked.`}
          </Line>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setResult(actions.fund(m.id))} tone="blue">
              <LockIcon />
              {cr ? `Accept and fund ${formatPKR(m.amount)}` : `Fund ${formatPKR(m.amount)}`}
            </Button>
            {cr ? (
              <Button onClick={() => setResult(actions.declineChange(cr))} tone="gray">
                Decline quote
              </Button>
            ) : null}
          </div>
        </div>
      );
    } else if (m.state === "funded") {
      title = `Waiting for ${freelancer} to submit`;
      body = <Line icon={<LockIcon />}>{formatPKR(m.amount)} is locked in escrow.</Line>;
    } else if (m.state === "submitted") {
      title = "Review the work";
      body = <ReviewActions d={d} onResult={setResult} />;
    } else {
      title = m.state === "released" ? "Paid" : "Releasing";
      body = (
        <Line icon={<UnlockIcon />} tone="success">
          {m.state === "released" ? `${formatPKR(m.amount)} released to ${freelancer}.` : "Approved. MilePay is releasing the money."}
        </Line>
      );
    }
  } else if (d.can.quote) {
    title = "Quote the change request";
    body = (
      <div className="grid gap-2">
        <Line icon={<DashedCircleIcon />}>{client} asked for new work. Price it below.</Line>
        <Link className={cn(U_LINK_BLUE, "w-fit")} href="#revisions">
          Go to the quote
        </Link>
      </div>
    );
  } else {
    if (m.state === "draft") {
      title = `Waiting for ${client} to fund`;
      body = <Line icon={<DashedCircleIcon />}>Start once {formatPKR(m.amount)} is locked.</Line>;
    } else if (m.state === "funded") {
      title = m.version ? `Submit version ${m.version + 1}` : "Submit your work";
      body = <SubmitForm d={d} key={`${m.id}:${m.version}`} onResult={setResult} />;
    } else if (m.state === "submitted") {
      title = `Waiting for ${client} to approve`;
      body = <Line icon={<LockIcon />}>Version {m.version} is with {client}. The money stays locked.</Line>;
    } else {
      title = m.state === "released" ? "Paid" : "Releasing";
      body = (
        <Line icon={<UnlockIcon />} tone="success">
          {m.state === "released" ? `You received ${formatPKR(d.tax.net)} after tax.` : "Approved. MilePay is releasing the money."}
        </Line>
      );
    }
  }

  return (
    <Panel bodyClassName="grid gap-4" id="actions" title={title}>
      {body}
      <ApiNotice result={result} />
      {d.can.dispute ? <DisputeButton d={d} onResult={setResult} /> : null}
    </Panel>
  );
}

function Line({ children, icon, tone }: { children: ReactNode; icon?: ReactNode; tone?: "success" | "danger" }) {
  return (
    <p
      className={cn(
        "m-0 flex items-start gap-2 text-[14px] leading-5 text-hp-body [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0",
        tone === "success" && "[&_svg]:text-success-foreground",
        tone === "danger" && "[&_svg]:text-destructive-foreground",
        !tone && "[&_svg]:text-hp-ink",
      )}
    >
      {icon}
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/* ---------------------------------------------------------------- review */

function ReviewActions({ d, onResult }: { d: MilestoneDetail; onResult: (r: ApiResult) => void }) {
  const [mode, setMode] = useState<"idle" | "revision">("idle");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const m = d.milestone;
  const freelancer = d.freelancer?.name ?? "the freelancer";
  const { used, included, left } = d.revisions;

  const trimmed = note.trim();
  const scope = isNewScope(trimmed);
  const matched = scope ? SCOPE_WORDS.find((w) => trimmed.toLowerCase().includes(w)) : undefined;
  const paid = scope || left === 0;

  const send = () => {
    if (!trimmed) {
      setError("Say what should change");
      return;
    }
    const r = actions.requestRevision(m.id, trimmed);
    onResult(r);
    if (r.ok) {
      setNote("");
      setMode("idle");
    }
  };

  return (
    <div className="grid gap-4">
      <p className="m-0 text-[14px] leading-5 text-hp-body">
        Approving releases <span className="font-medium text-hp-ink tabular-nums">{formatPKR(m.amount)}</span> to {freelancer}.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onResult(actions.approve(m.id))} tone="blue">
          <CircleCheckIcon />
          Approve and release
        </Button>
        <Button aria-expanded={mode === "revision"} onClick={() => setMode(mode === "revision" ? "idle" : "revision")} tone="gray">
          Request revision
        </Button>
      </div>
      {mode === "revision" ? (
        <div className="grid gap-3 rounded-[12px] border border-(--u-line) bg-(--u-plate) p-3 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
          <Field
            error={error}
            hint={`${used} of ${included} revisions used.`}
            label="What should change?"
          >
            {(p) => (
              <Textarea
                {...p}
                autoFocus
                onChange={(e) => {
                  setNote(e.target.value);
                  if (error) setError("");
                }}
                placeholder={`e.g. ${WORK_COPY[d.workType].fix}`}
                rows={3}
                value={note}
              />
            )}
          </Field>
          <p
            aria-live="polite"
            className={cn("m-0 flex items-start gap-2 text-[13px] leading-5", paid && trimmed ? "text-hp-ink" : "text-hp-muted")}
          >
            <ScaleIcon className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium text-hp-ink">Scope check: </span>
              {!trimmed
                ? "type a note to check it."
                : scope
                  ? `looks like new work (“${matched}”). ${freelancer} quotes it first.`
                  : left === 0
                    ? "no included revisions left, so it becomes a paid change request."
                    : `counts as revision ${used + 1} of ${included}. No extra cost.`}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={send} tone="dark">
              {paid && trimmed ? "Send as change request" : "Send revision"}
            </Button>
            <Button onClick={() => setMode("idle")} tone="ghost">
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- dispute */

function DisputeButton({ d, onResult }: { d: MilestoneDetail; onResult: (r: ApiResult) => void }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const raise = () => {
    if (!note.trim()) {
      setError("Say what went wrong");
      return;
    }
    const r = actions.dispute(d.milestone.id, note.trim());
    onResult(r);
    if (r.ok) {
      setOpen(false);
      setNote("");
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-(--u-line) pt-4">
      <Dialog
        description={`${formatPKR(d.milestone.amount)} stays frozen until an admin resolves it.`}
        footer={
          <>
            <DialogClose>Cancel</DialogClose>
            <Button onClick={raise} tone="danger">
              <SnowflakeIcon />
              Raise dispute
            </Button>
          </>
        }
        onOpenChange={setOpen}
        open={open}
        title="Raise a dispute?"
        trigger={
          <Button size="sm" tone="danger">
            <SnowflakeIcon />
            Raise a dispute
          </Button>
        }
      >
        <Field error={error} label="What went wrong?">
          {(p) => (
            <Textarea
              {...p}
              onChange={(e) => {
                setNote(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. The delivery doesn't match the agreed scope"
              rows={3}
              value={note}
            />
          )}
        </Field>
      </Dialog>
    </div>
  );
}
