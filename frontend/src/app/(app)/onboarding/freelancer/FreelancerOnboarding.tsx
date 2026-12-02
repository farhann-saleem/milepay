"use client";

// /onboarding/freelancer: 4 short steps (ONBOARDING_STEPS.freelancer), each one an unfair.so
// style card with a live preview of what it sets up.
//   0 You             what you do (6 types plus Other), solo or team, your name
//                     + the relationship in 3 steps (client locks, you work, client approves)
//   1 Tax             PSEB yes/no, plus the number if yes
// Self signup (nobody invited you):
//   2 First contract  client name, email, country, revisions, milestones
//   3 Invite          copy the invite link, then the dashboard
// Invited by a client (a pending contract with freelancer = me, created by the client):
//   2 Invitation      "{Client} invited you": the terms, Accept or Decline
//   3 Accepted        the client locks the money next, then the dashboard
// The freelancer never funds or approves: those are the client's moves.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { Field, Input, Select } from "@/components/app/Field";
import { PlusIcon, UsersIcon } from "@/components/app/icons";
import {
  ChoiceCards,
  ContractPreview,
  ContractSummary,
  CopyField,
  DeclineBox,
  FieldGroup,
  FlowPreview,
  FormError,
  HANDOVER,
  HIRE_LABEL,
  InvitePreview,
  MILESTONE_EXAMPLES,
  MoneyInput,
  NumberStepper,
  Rise,
  StepCard,
  TaxPreview,
  TrashIcon,
  U_BTN_WHITE,
  useOnboardingForm,
  UserIcon,
  WORK_CHOICES,
  WORK_ICON,
  type WorkChoice,
} from "@/components/app/onboarding";
import { COUNTRIES, COUNTRY_CODES, ONBOARDING_STEPS, WORK_TYPES } from "@/lib/milepay/constants";
import { toDateInput } from "@/lib/milepay/format";
import { useMilePaySelector, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { actions, completeOnboarding, getSnapshot, updateProfile } from "@/lib/milepay/store";
import type { CountryCode, DraftMilestone, FreelancerOnboarding as FDraft, MilePayDB, User, WorkType } from "@/lib/milepay/types";

const STEPS = ONBOARDING_STEPS.freelancer;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_MILESTONES = 6;
const DAY = 86_400_000;
const DEFAULT_REVISIONS = 2;

interface FForm {
  name: string;
  mode: "solo" | "agency";
  teamSize: number;
  workType: WorkType | null;
  /** Present (even "") when "Other" is chosen. */
  workTypeOther?: string;
  city: string;
  psebRegistered: boolean | null;
  psebNo: string;
  contract: FDraft["contract"];
  /** The contract this freelancer created (self signup). */
  contractId: string;
  /** The contract a client invited this freelancer to (invite signup). */
  invitedId: string;
}

type Errors = Record<string, string>;

const choiceOf = (f: FForm): WorkChoice | null => (f.workTypeOther !== undefined ? "other" : f.workType);

/** The newest contract a client sent this freelancer that still needs an answer. */
function pendingInvite(db: MilePayDB, me: string) {
  return (
    db.contracts
      .filter((c) => c.freelancer === me && c.createdBy !== me && c.status === "pending")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
  );
}

/** After a failed Continue, move focus to the first field with an error. */
function focusFirstInvalid() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('#main form [aria-invalid="true"]');
    if (!el) return;
    const target = el.tagName === "FIELDSET" ? el.querySelector<HTMLElement>("input:not([disabled])") : el;
    target?.focus();
  });
}

function useContract(id: string) {
  return useMilePaySelector(
    (s) => {
      const c = id ? (s.db.contracts.find((x) => x.id === id) ?? null) : null;
      if (!c) return null;
      return {
        contract: c,
        milestones: s.db.milestones.filter((m) => m.contract === id).sort((a, b) => a.n - b.n),
        client: s.db.users[c.client] ?? null,
      };
    },
    [id],
  );
}

export function FreelancerOnboarding() {
  const { user } = useSession();
  if (!user || user.role !== "freelancer") return null;
  return <Flow user={user} />;
}

function Flow({ user }: { user: User }) {
  const router = useRouter();
  const now = useNow();
  const { form, update, step, go, moved, discard } = useOnboardingForm<"freelancer", FForm>((saved) => {
    const s = saved as Partial<FForm>;
    const invite = s.invitedId === undefined ? pendingInvite(getSnapshot().db, user.id) : null;
    return {
      name: s.name ?? user.name,
      mode: s.mode ?? (user.teamSize && user.teamSize > 1 ? "agency" : "solo"),
      teamSize: s.teamSize ?? (user.teamSize && user.teamSize > 1 ? user.teamSize : 3),
      workType: s.workType ?? invite?.workType ?? null,
      workTypeOther: s.workTypeOther,
      city: s.city ?? user.city ?? "",
      psebRegistered: s.psebRegistered ?? null,
      psebNo: s.psebNo ?? "",
      contract: s.contract ?? { clientName: "", clientEmail: "", country: "US", title: "", revisions: DEFAULT_REVISIONS, milestones: [] },
      contractId: s.contractId ?? "",
      invitedId: s.invitedId ?? invite?.id ?? "",
    };
  }, STEPS.length);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const invited = useContract(form.invitedId);

  const set = (patch: Partial<FForm>, clear: string[] = []) => {
    update(patch);
    if (clear.some((k) => errors[k])) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !clear.includes(k))));
  };
  const fail = (e: Errors) => {
    setErrors(e);
    focusFirstInvalid();
    return false;
  };

  const choice = choiceOf(form);
  const workType: WorkType = form.workType ?? "writer";

  /* ------------------------------------------------------------ validation */

  const validate = (i: number): boolean => {
    const e: Errors = {};
    if (i === 0) {
      if (!choice) e.work = "Pick the kind of work you do";
      if (choice === "other" && !form.workTypeOther?.trim()) e.other = "Say what you do in a few words";
      if (!form.name.trim()) e.name = form.mode === "agency" ? "Add your team name" : "Add your name";
    }
    if (i === 1) {
      if (form.psebRegistered === null) e.pseb = "Choose yes or no";
      if (form.psebRegistered && form.psebNo.trim().length < 4) e.psebNo = "Add your PSEB number";
    }
    if (i === 2 && !form.invitedId && !form.contractId) {
      const c = form.contract;
      if (!c.clientName.trim()) e.clientName = "Add your client's name";
      if (!EMAIL.test(c.clientEmail.trim())) e.clientEmail = "Add a valid email";
      else if (c.clientEmail.trim().toLowerCase() === user.email) e.clientEmail = "That's your own email";
      if (!c.milestones.length) e.milestones = "Add at least one milestone";
      const today = toDateInput(now);
      c.milestones.forEach((m, j) => {
        if (!m.title.trim()) e[`m${j}.title`] = "Name this milestone";
        if (!(m.amount > 0)) e[`m${j}.amount`] = "Add an amount";
        else if (m.amount > 50_000_000) e[`m${j}.amount`] = "Up to PKR 50,000,000";
        if (!m.due) e[`m${j}.due`] = "Pick a date";
        else if (m.due < today) e[`m${j}.due`] = "Pick a date from today on";
      });
    }
    return Object.keys(e).length ? fail(e) : (setErrors({}), true);
  };

  /* --------------------------------------------------------------- moving */

  const toStep = (to: number, patch?: Partial<FForm>) => {
    setErrors({});
    // Entering the contract step with no milestones yet: start one empty row due in two weeks.
    if (to === 2 && !form.invitedId && !form.contractId && !form.contract.milestones.length && !patch) {
      go(to, { contract: { ...form.contract, milestones: [{ title: "", amount: 0, due: toDateInput(now + 14 * DAY) }] } });
      return;
    }
    go(to, patch);
  };

  const profile = (): Partial<User> => ({
    name: form.name.trim() || user.name,
    workType,
    teamSize: form.mode === "agency" ? form.teamSize : 1,
    ...(form.city.trim() ? { city: form.city.trim() } : {}),
    platforms: user.platforms ?? [],
    pseb: form.psebRegistered ? form.psebNo.trim() : undefined,
    payout: user.payout ?? "bank",
  });

  const finish = () => {
    setBusy(true);
    discard();
    completeOnboarding(profile());
    router.push(routes.dashboard);
  };

  const onContinue = () => {
    if (!validate(step)) return;
    if (step === 0) updateProfile({ name: form.name.trim(), workType, teamSize: form.mode === "agency" ? form.teamSize : 1 });
    // Saved now: accepting an invitation re-checks the tax against the freelancer's PSEB status.
    if (step === 1) updateProfile({ pseb: form.psebRegistered ? form.psebNo.trim() : undefined });
    if (step === 2 && !form.invitedId && !form.contractId) {
      setBusy(true);
      updateProfile(profile());
      const c = form.contract;
      const r = actions.createContract({
        otherName: c.clientName.trim(),
        otherEmail: c.clientEmail.trim(),
        country: c.country,
        title: (c.title.trim() || `${choice === "other" ? form.workTypeOther?.trim() || "Work" : HIRE_LABEL[workType]} for ${c.clientName.trim()}`).slice(0, 60),
        revisions: c.revisions,
        workType,
        pseb: form.psebRegistered ? form.psebNo.trim() : undefined,
        milestones: c.milestones.map((m) => ({ title: m.title.trim(), amount: m.amount, due: m.due })),
      });
      setBusy(false);
      if (!r.ok || !r.data) return fail({ form: r.note || "Couldn't create the contract. Try again." });
      go(3, { contractId: r.data.id });
      return;
    }
    if (step === STEPS.length - 1) return finish();
    toStep(step + 1);
  };

  const common = {
    steps: STEPS,
    step,
    onBack: step > 0 ? () => toStep(step - 1) : undefined,
    onContinue,
    continueLoading: busy,
    focusHeading: moved,
  };

  const examples = MILESTONE_EXAMPLES[choice ?? "other"];
  const clientName = invited?.client?.name ?? "";

  /* ---------------------------------------------------------------- step 0 */
  if (step === 0) {
    return (
      <StepCard
        {...common}
        description={clientName ? `${clientName} invited you. First, a little about you.` : undefined}
        preview={
          <FlowPreview
            amount={invited?.milestones[0]?.amount}
            client={{ name: clientName || "Your client", src: invited?.client?.avatar }}
            freelancer={{ name: form.name.trim() || "You" }}
            title={invited?.milestones[0]?.title ?? examples[0]!}
          />
        }
        relationship
        title="What do you do?"
      >
        <FieldGroup>
          <ChoiceCards
            columns={4}
            error={errors.work}
            hideLegend
            legend="Your kind of work"
            onValueChange={(v) => {
              if (v === "other") {
                set({ workTypeOther: form.workTypeOther ?? "", workType: form.workType ?? "writer" }, ["work"]);
                if (choice !== "other") requestAnimationFrame(() => document.querySelector<HTMLInputElement>("[data-work-other]")?.focus());
              } else set({ workType: v, workTypeOther: undefined }, ["work", "other"]);
            }}
            options={WORK_CHOICES.map(({ value, label }) => {
              const Icon = WORK_ICON[value];
              return { value, label, media: <Icon /> };
            })}
            value={choice}
          />
          {choice === "other" ? (
            <div className="grid grid-cols-2 items-start gap-4 max-tablet:grid-cols-1">
              <Field error={errors.other} label="Your work">
                {(p) => (
                  <Input {...p} data-work-other="" maxLength={40} onChange={(e) => set({ workTypeOther: e.target.value }, ["other"])} placeholder="Voice artist" value={form.workTypeOther ?? ""} />
                )}
              </Field>
              <Field label="You deliver">
                {(p) => <Select {...p} onChange={(e) => set({ workType: e.target.value as WorkType })} options={HANDOVER} value={form.workType ?? "writer"} />}
              </Field>
            </div>
          ) : null}
        </FieldGroup>

        {/* Solo or team first: it decides whether the name below is yours or your team's. */}
        <FieldGroup>
          <ChoiceCards
            layout="row"
            legend="You work"
            onValueChange={(mode) => set({ mode })}
            options={[
              { value: "solo", label: "Solo", media: <UserIcon /> },
              { value: "agency", label: "With a team", media: <UsersIcon /> },
            ]}
            value={form.mode}
          />
          {form.mode === "agency" ? (
            <Field label="Team size">
              {(p) => <NumberStepper {...p} max={50} min={2} onChange={(teamSize) => set({ teamSize })} unit="people" value={form.teamSize} />}
            </Field>
          ) : null}
        </FieldGroup>

        <FieldGroup>
          <Field error={errors.name} label={form.mode === "agency" ? "Team name" : "Your name"}>
            {(p) => (
              <Input
                {...p}
                autoComplete={form.mode === "agency" ? "organization" : "name"}
                onChange={(e) => set({ name: e.target.value }, ["name"])}
                placeholder={form.mode === "agency" ? "Lahore Labs" : "Sana Malik"}
                value={form.name}
              />
            )}
          </Field>
        </FieldGroup>
      </StepCard>
    );
  }

  /* ---------------------------------------------------------------- step 1 */
  if (step === 1) {
    return (
      <StepCard
        {...common}
        description="Cuts tax on foreign work to 0.25%. Without it, 1% (example)."
        preview={<TaxPreview amount={invited?.milestones[0]?.amount} registered={form.psebRegistered} />}
        title="Are you registered with PSEB?"
      >
        <FieldGroup>
          <ChoiceCards
            error={errors.pseb}
            hideLegend
            layout="row"
            legend="Registered with the Pakistan Software Export Board?"
            onValueChange={(v) => {
              set({ psebRegistered: v === "yes" }, ["pseb"]);
              if (v === "yes") requestAnimationFrame(() => document.querySelector<HTMLInputElement>("[data-pseb-no]")?.focus());
            }}
            options={[
              { value: "yes", label: "Yes" },
              { value: "no", label: "Not yet" },
            ]}
            value={form.psebRegistered === null ? null : form.psebRegistered ? "yes" : "no"}
          />
          {form.psebRegistered ? (
            <Field error={errors.psebNo} label="PSEB number">
              {(p) => <Input {...p} autoComplete="off" data-pseb-no="" onChange={(e) => set({ psebNo: e.target.value }, ["psebNo"])} placeholder="Your registration number" value={form.psebNo} />}
            </Field>
          ) : null}
        </FieldGroup>
      </StepCard>
    );
  }

  /* ------------------------------------------------------- invited: 2 and 3 */
  if (form.invitedId) {
    if (step === 2) return <InvitationStep common={common} contractId={form.invitedId} finish={finish} goNext={() => toStep(3)} />;
    return <AcceptedStep common={common} contractId={form.invitedId} />;
  }

  /* ---------------------------------------------------------------- step 2 */
  if (step === 2) {
    return form.contractId ? (
      <CreatedStep common={common} contractId={form.contractId} onRecreate={() => go(2, { contractId: "" })} />
    ) : (
      <ContractStep choice={choice ?? "other"} common={common} errors={errors} form={form} now={now} set={set} workType={workType} />
    );
  }

  /* ---------------------------------------------------------------- step 3 */
  return <InviteStep common={common} form={form} me={user} onRecreate={() => toStep(2, { contractId: "" })} />;
}

type Common = {
  steps: readonly string[];
  step: number;
  onBack?: () => void;
  onContinue: () => void;
  continueLoading?: boolean;
  focusHeading?: boolean;
};

function GoneStep({ common, onRecreate }: { common: Common; onRecreate: () => void }) {
  return (
    <StepCard
      {...common}
      continueLabel="Create it again"
      description="The demo data was reset. Your answers are still here."
      onContinue={onRecreate}
      preview={<ContractPreview milestone={{ title: "", amount: 0 }} other={{ name: "", role: "client" }} status="draft" statusText="Not sent yet" />}
      title="Your contract is gone"
    />
  );
}

/* ================================================================ step 2, self signup */

function ContractStep({
  common,
  form,
  set,
  errors,
  choice,
  now,
  workType,
}: {
  common: Common;
  form: FForm;
  set: (patch: Partial<FForm>, clear?: string[]) => void;
  errors: Errors;
  choice: WorkChoice;
  now: number;
  workType: WorkType;
}) {
  const c = form.contract;
  const examples = MILESTONE_EXAMPLES[choice];
  const setC = (patch: Partial<FForm["contract"]>, clear: string[] = []) => set({ contract: { ...c, ...patch } }, [...clear, "form"]);
  const setM = (j: number, patch: Partial<DraftMilestone>, key: string) =>
    setC({ milestones: c.milestones.map((m, k) => (k === j ? { ...m, ...patch } : m)) }, [`m${j}.${key}`, "milestones"]);
  const add = () => {
    const last = c.milestones[c.milestones.length - 1];
    const base = last?.due ? new Date(last.due).getTime() : now;
    setC({ milestones: [...c.milestones, { title: "", amount: 0, due: toDateInput(base + 14 * DAY) }] }, ["milestones"]);
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[data-milestone-title="${c.milestones.length}"]`)?.focus());
  };
  const remove = (j: number) => {
    setC({ milestones: c.milestones.filter((_, k) => k !== j) });
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("#add-milestone")?.focus());
  };
  const first = c.milestones[0] ?? { title: "", amount: 0, due: "" };
  const total = c.milestones.reduce((s, m) => s + (m.amount || 0), 0);
  const name = c.clientName.trim();

  return (
    <StepCard
      {...common}
      continueLabel="Create contract"
      description="Your client locks the money before you start."
      preview={
        <ContractPreview
          milestone={first}
          more={c.milestones.length - 1}
          now={now}
          other={{ name, role: "client" }}
          revisions={c.revisions}
          status="draft"
          statusText={`${name || "Your client"} locks it before you start`}
          titleHint={examples[0]}
          total={total}
          work={choice === "other" ? (form.workTypeOther?.trim() || undefined) : WORK_TYPES[workType].person}
        />
      }
      title="Who is your first client?"
    >
      <FieldGroup className="grid-cols-2 max-tablet:grid-cols-1">
        <Field error={errors.clientName} label="Client name">
          {(p) => <Input {...p} autoComplete="off" onChange={(e) => setC({ clientName: e.target.value }, ["clientName"])} placeholder="Acme Inc" value={c.clientName} />}
        </Field>
        <Field error={errors.clientEmail} label="Client email">
          {(p) => (
            <Input {...p} autoComplete="off" inputMode="email" onChange={(e) => setC({ clientEmail: e.target.value }, ["clientEmail"])} placeholder="client@company.com" type="email" value={c.clientEmail} />
          )}
        </Field>
        <Field label="Client's country">
          {(p) => (
            <Select
              {...p}
              onChange={(e) => setC({ country: e.target.value as CountryCode })}
              options={COUNTRY_CODES.map((k) => ({ value: k, label: `${COUNTRIES[k].flag}  ${COUNTRIES[k].name}` }))}
              value={c.country}
            />
          )}
        </Field>
        <Field label="Revisions per milestone">
          {(p) => <NumberStepper {...p} max={10} min={0} onChange={(revisions) => setC({ revisions })} unit="revisions" value={c.revisions ?? DEFAULT_REVISIONS} />}
        </Field>
      </FieldGroup>

      <Rise className="grid min-w-0 grid-cols-1 gap-3">
        <ol className="m-0 grid list-none gap-4 p-0">
          {c.milestones.map((m, j) => (
            <li className={cn("relative grid min-w-0 grid-cols-2 items-start gap-4", j > 0 && "border-t border-(--u-line) pt-4")} key={j}>
              <Field className="col-span-2" error={errors[`m${j}.title`]} label={c.milestones.length > 1 ? `Milestone ${j + 1}` : "First milestone"}>
                {(p) => (
                  <Input {...p} data-milestone-title={j} maxLength={60} onChange={(e) => setM(j, { title: e.target.value }, "title")} placeholder={examples[j] ?? examples[0]} value={m.title} />
                )}
              </Field>
              <Field error={errors[`m${j}.amount`]} label="Amount">
                {(p) => <MoneyInput {...p} onValueChange={(amount) => setM(j, { amount }, "amount")} placeholder="150,000" value={m.amount} />}
              </Field>
              <Field error={errors[`m${j}.due`]} label="Due">
                {(p) => <Input {...p} min={toDateInput(now)} onChange={(e) => setM(j, { due: e.target.value }, "due")} type="date" value={m.due} />}
              </Field>
              {c.milestones.length > 1 ? (
                <button
                  aria-label={`Remove milestone ${j + 1}`}
                  className={cn(
                    "absolute right-0 grid size-8 place-items-center rounded-[8px] text-(--u-muted) outline-none transition-colors hover:bg-foreground/4 hover:text-(--u-ink) focus-visible:ring-2 focus-visible:ring-ring",
                    j > 0 ? "top-[10px]" : "top-[-6px]",
                  )}
                  onClick={() => remove(j)}
                  type="button"
                >
                  <TrashIcon className="size-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ol>
        {errors.milestones ? (
          <p className="m-0 text-[13px] leading-5 text-destructive-foreground" role="alert">
            {errors.milestones}
          </p>
        ) : null}
        {c.milestones.length < MAX_MILESTONES ? (
          <button
            className="inline-flex w-fit items-center gap-1.5 rounded-[8px] text-[14px] leading-5 font-medium text-(--u-ink) underline decoration-(--u-line) underline-offset-4 outline-none hover:decoration-(--u-ink) focus-visible:ring-2 focus-visible:ring-ring"
            id="add-milestone"
            onClick={add}
            type="button"
          >
            <PlusIcon className="size-4" />
            Add another milestone
          </button>
        ) : null}
        <FormError>{errors.form}</FormError>
      </Rise>
    </StepCard>
  );
}

/** Back on the contract step after it was created: the terms are fixed, so just show them. */
function CreatedStep({ common, contractId, onRecreate }: { common: Common; contractId: string; onRecreate: () => void }) {
  const data = useContract(contractId);
  const now = useNow();
  if (!data) return <GoneStep common={common} onRecreate={onRecreate} />;
  const total = data.milestones.reduce((s, m) => s + m.amount, 0);
  const first = data.milestones[0];
  const name = data.client?.name ?? "Your client";
  return (
    <StepCard
      {...common}
      preview={
        <ContractPreview
          milestone={{ title: first?.title ?? "", amount: first?.amount ?? 0, due: first?.due }}
          more={data.milestones.length - 1}
          now={now}
          other={{ name, role: "client" }}
          revisions={data.contract.revisions}
          status="waiting_accept"
          statusText={`Waiting for ${name} to accept`}
          total={total}
          work={WORK_TYPES[data.contract.workType].person}
        />
      }
      title="Your first contract is ready"
    />
  );
}

/* ================================================================ step 3, self signup */

function InviteStep({ common, form, me, onRecreate }: { common: Common; form: FForm; me: User; onRecreate: () => void }) {
  const data = useContract(form.contractId);
  const [origin] = useState(() => window.location.origin);
  if (!data) return <GoneStep common={common} onRecreate={onRecreate} />;
  const email = data.client?.email ?? form.contract.clientEmail;
  const link = origin + routes.invite(form.contractId, "client", email);
  const clientName = data.client?.name ?? form.contract.clientName;
  const total = data.milestones.reduce((s, m) => s + m.amount, 0);

  return (
    <StepCard
      {...common}
      continueLabel="Go to dashboard"
      description={`${clientName} accepts, locks the money, then you start.`}
      preview={<InvitePreview from={{ name: me.name, src: me.avatar }} fromRole="freelancer" sent title={data.contract.title} total={total} />}
      title={`Send ${clientName} this link`}
    >
      <FieldGroup>
        <CopyField label="Invite link" value={link} />
      </FieldGroup>
    </StepCard>
  );
}

/* ================================================================ invited: step 2 */

function InvitationStep({ common, contractId, goNext, finish }: { common: Common; contractId: string; goNext: () => void; finish: () => void }) {
  const data = useContract(contractId);
  const now = useNow();
  const [declining, setDeclining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!data) {
    return (
      <StepCard
        {...common}
        continueLabel="Go to dashboard"
        description="The demo data was reset."
        onContinue={finish}
        preview={<ContractPreview milestone={{ title: "", amount: 0 }} other={{ name: "", role: "client" }} status="declined" statusText="Not found" />}
        title="We couldn't find your invitation"
      />
    );
  }

  const { contract, milestones, client } = data;
  const cName = client?.name ?? "Your client";
  const pending = contract.status === "pending";
  const total = milestones.reduce((s, m) => s + m.amount, 0);
  const first = milestones[0];

  const accept = () => {
    if (contract.status !== "pending") return contract.status === "active" ? goNext() : finish();
    const r = actions.acceptContract(contract.id);
    if (!r.ok) return setError(r.note);
    goNext();
  };

  return (
    <StepCard
      {...common}
      continueLabel={pending ? "Accept" : contract.status === "active" ? "Continue" : "Go to dashboard"}
      description={pending ? "Your client locks the money before you start." : contract.status === "active" ? "You accepted these terms." : "You declined this contract."}
      onContinue={accept}
      preview={
        <ContractPreview
          milestone={{ title: first?.title ?? "", amount: first?.amount ?? 0, due: first?.due }}
          more={milestones.length - 1}
          now={now}
          other={{ name: cName, src: client?.avatar, role: "client" }}
          revisions={contract.revisions}
          status={pending ? "waiting_accept" : contract.status === "active" ? "waiting_lock" : "declined"}
          statusText={pending ? `${cName} locks it after you accept` : contract.status === "active" ? `Waiting for ${cName} to lock it` : "Declined"}
          total={total}
          work={WORK_TYPES[contract.workType].person}
        />
      }
      secondary={
        pending && !declining ? (
          <button className={U_BTN_WHITE} onClick={() => setDeclining(true)} type="button">
            Decline
          </button>
        ) : null
      }
      title={`${cName} invited you`}
      variant={declining ? "declining" : ""}
    >
      <ContractSummary
        contract={contract}
        from={client}
        fromRole="client"
        line={`${contract.revisions} revision${contract.revisions === 1 ? "" : "s"} per milestone. Paid when ${cName} approves each one.`}
        milestones={milestones}
        now={now}
      />
      {declining ? <DeclineBox contractId={contract.id} onCancel={() => setDeclining(false)} onDone={finish} otherName={cName} placeholder="The budget doesn't fit this work" /> : null}
      {error ? (
        <Rise>
          <FormError>{error}</FormError>
        </Rise>
      ) : null}
    </StepCard>
  );
}

/* ================================================================ invited: step 3 */

function AcceptedStep({ common, contractId }: { common: Common; contractId: string }) {
  const data = useContract(contractId);
  const now = useNow();
  const first = data?.milestones[0];
  const cName = data?.client?.name ?? "Your client";
  const locked = !!first && first.state !== "draft";
  const total = data?.milestones.reduce((s, m) => s + m.amount, 0) ?? 0;
  return (
    <StepCard
      {...common}
      continueLabel="Go to dashboard"
      description={locked ? "The money is locked. You can start the work." : `${cName} locks the money next. Then you start.`}
      preview={
        <ContractPreview
          milestone={{ title: first?.title ?? "", amount: first?.amount ?? 0, due: first?.due }}
          more={(data?.milestones.length ?? 1) - 1}
          now={now}
          other={{ name: cName, src: data?.client?.avatar, role: "client" }}
          revisions={data?.contract.revisions}
          status={locked ? "locked" : "waiting_lock"}
          statusText={locked ? `Locked by ${cName}` : `Waiting for ${cName} to lock it`}
          total={total}
          work={data ? WORK_TYPES[data.contract.workType].person : undefined}
        />
      }
      title="You're in"
    />
  );
}
