"use client";

// "New contract" from anywhere in the signed-in app: one dialog, opened through context by the
// sidebar, first-time heroes, the rail and page headers. It goes through the real engine
// (actions.createContract: role guard, validation, tax type, hash-chained "created" entries) and
// ends with the invite link for the other side. Both roles can start one.
import { createContext, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { COUNTRIES, COUNTRY_CODES, WORK_TYPES, WORK_TYPE_KEYS } from "@/lib/milepay/constants";
import { formatPKR, toDateInput } from "@/lib/milepay/format";
import { useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { actions, createDemoInvitation } from "@/lib/milepay/store";
import type { Contract, WorkType } from "@/lib/milepay/types";
import { Dialog } from "../Dialog";
import { Field, Input, Select } from "../Field";
import { CopyIcon } from "../icons";
import { U_BTN_BLUE, U_BTN_WHITE } from "./tokens";
import { workCopyOf, workKeyOf } from "./workCopy";

interface NewContractApi {
  /** Open the dialog. */
  open: () => void;
  /** Client only: a demo freelancer sends a sample invitation through the engine. */
  sampleInvitation: () => { ok: boolean; note: string };
}

const Ctx = createContext<NewContractApi>({ open: () => {}, sampleInvitation: () => ({ ok: false, note: "" }) });

export const useNewContract = () => useContext(Ctx);

export function NewContractProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const api = useMemo<NewContractApi>(
    () => ({
      open: () => {
        setRound((r) => r + 1);
        setOpen(true);
      },
      sampleInvitation: () => {
        const r = createDemoInvitation();
        return { ok: r.ok, note: r.note };
      },
    }),
    [],
  );
  return (
    <Ctx.Provider value={api}>
      {children}
      <NewContractDialog key={round} onOpenChange={setOpen} open={open} />
    </Ctx.Provider>
  );
}

const DAY = 86_400_000;

function NewContractDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user } = useSession();
  const now = useNow();
  const copy = workCopyOf(user);
  const freelancerSide = user?.role !== "client";
  const other = freelancerSide ? "client" : "freelancer";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("US");
  const initialWork = workKeyOf(user);
  const [workType, setWorkType] = useState<WorkType>(initialWork === "other" ? "developer" : initialWork);
  const [title, setTitle] = useState(copy.milestones[0]);
  const [amount, setAmount] = useState("150000");
  const [due, setDue] = useState(() => toDateInput((now || Date.now()) + 14 * DAY));
  const [error, setError] = useState<{ field: string; note: string } | null>(null);
  const [done, setDone] = useState<Contract | null>(null);
  const [copied, setCopied] = useState(false);

  if (!user) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = Math.round(Number(amount.replace(/[^\d]/g, "")));
    if (!name.trim()) return setError({ field: "name", note: `Add the ${other}'s name` });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError({ field: "email", note: "Add a valid email" });
    if (!title.trim()) return setError({ field: "title", note: "Name the milestone" });
    if (!(value > 0)) return setError({ field: "amount", note: "Add an amount in PKR" });
    const r = actions.createContract({
      otherName: name.trim(),
      otherEmail: email.trim(),
      country: freelancerSide ? country : undefined,
      workType: freelancerSide ? undefined : workType,
      title: `${copy.project} with ${name.trim()}`.slice(0, 60),
      revisions: 2,
      milestones: [{ title: title.trim(), amount: value, due: due || undefined }],
    });
    if (!r.ok || !r.data) return setError({ field: "form", note: r.note || "Couldn't create the contract" });
    setError(null);
    setDone(r.data as Contract);
  };

  const link = done && typeof window !== "undefined" ? `${window.location.origin}${routes.invite(done.id, other, email.trim())}` : "";
  const errorFor = (f: string) => (error?.field === f ? error.note : undefined);

  return (
    <Dialog
      description={
        done
          ? `Send this link to ${name.trim()}. They accept the terms, then ${freelancerSide ? "lock the first milestone" : "you lock the first milestone"}.`
          : freelancerSide
            ? "Your client locks the money before you start. Nothing is charged in this demo."
            : "You lock the money first and release it only when you approve."
      }
      footer={
        done ? (
          <button className={U_BTN_BLUE} onClick={() => onOpenChange(false)} type="button">
            Done
          </button>
        ) : (
          <>
            <button className={U_BTN_WHITE} onClick={() => onOpenChange(false)} type="button">
              Cancel
            </button>
            <button className={U_BTN_BLUE} form="new-contract" type="submit">
              Create contract
            </button>
          </>
        )
      }
      onOpenChange={onOpenChange}
      open={open}
      title={done ? `Contract #${done.no} is ready` : "New contract"}
    >
      {done ? (
        <div className="grid gap-3">
          <Field label="Invite link">
            {(p) => (
              <div className="flex gap-2">
                <Input {...p} className="flex-1 text-[13px]" onFocus={(e) => e.currentTarget.select()} readOnly value={link} />
                <button
                  className={cn(U_BTN_WHITE, "h-10 px-3")}
                  onClick={() => {
                    navigator.clipboard?.writeText(link).then(
                      () => setCopied(true),
                      () => setCopied(false),
                    );
                  }}
                  type="button"
                >
                  <CopyIcon />
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            )}
          </Field>
          <p className="m-0 text-[13px] leading-5 text-(--u-muted)">
            {title.trim()} · {formatPKR(Math.round(Number(amount.replace(/[^\d]/g, ""))))} · waiting for {name.trim()} to accept
          </p>
        </div>
      ) : (
        <form className="grid gap-4" id="new-contract" noValidate onSubmit={submit}>
          <div className="grid grid-cols-2 gap-3 max-tablet:grid-cols-1">
            <Field error={errorFor("name")} label={freelancerSide ? "Client name" : "Freelancer name"}>
              {(p) => <Input {...p} autoComplete="off" onChange={(e) => setName(e.target.value)} placeholder={freelancerSide ? "Company or person" : "Name"} value={name} />}
            </Field>
            <Field error={errorFor("email")} label="Email">
              {(p) => <Input {...p} autoComplete="off" inputMode="email" onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" type="email" value={email} />}
            </Field>
          </div>
          {freelancerSide ? (
            <Field label="Client's country">
              {(p) => (
                <Select
                  {...p}
                  onChange={(e) => setCountry(e.target.value)}
                  options={COUNTRY_CODES.map((c) => ({ value: c, label: COUNTRIES[c].name }))}
                  value={country}
                />
              )}
            </Field>
          ) : (
            <Field label="Work type">
              {(p) => (
                <Select
                  {...p}
                  onChange={(e) => setWorkType(e.target.value as WorkType)}
                  options={WORK_TYPE_KEYS.map((w) => ({ value: w, label: WORK_TYPES[w].label }))}
                  value={workType}
                />
              )}
            </Field>
          )}
          <Field error={errorFor("title")} label="First milestone">
            {(p) => <Input {...p} onChange={(e) => setTitle(e.target.value)} value={title} />}
          </Field>
          <div className="grid grid-cols-2 gap-3 max-tablet:grid-cols-1">
            <Field error={errorFor("amount")} label="Amount (PKR)">
              {(p) => <Input {...p} inputMode="numeric" onChange={(e) => setAmount(e.target.value)} value={amount} />}
            </Field>
            <Field label="Due" optional>
              {(p) => <Input {...p} onChange={(e) => setDue(e.target.value)} type="date" value={due} />}
            </Field>
          </div>
          {error?.field === "form" ? (
            <p className="m-0 text-[13px] leading-5 text-destructive-foreground" role="alert">
              {error.note}
            </p>
          ) : null}
        </form>
      )}
    </Dialog>
  );
}
