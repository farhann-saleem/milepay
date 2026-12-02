"use client";

// /onboarding/client: 3 short steps (ONBOARDING_STEPS.client), each one an unfair.so style card
// with a live preview of what it sets up.
//   0 Your company      name, country, what you hire for (optional)
//                       + the relationship in 3 steps (you lock, freelancer works, you approve)
//   1 Your invitation
//       invited by a freelancer: "{Freelancer} invited you", the terms, Accept or Decline
//       nobody invited you:      "Invite your freelancer" (name, email, work type, first
//                                milestone), or "Try a sample invitation" for that work type
//   2 First milestone
//       you accepted an invitation: lock the first milestone now (the lock closes) or later
//       you invited a freelancer:   copy the invite link; you lock once they accept
// An invited client's country is the contract's (it decides the tax), so it can't be changed here.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Input, Select } from "@/components/app/Field";
import {
  ChoiceCards,
  ContractPreview,
  ContractSummary,
  CopyField,
  DeclineBox,
  FieldGroup,
  FlowPreview,
  FormError,
  HIRE_LABEL,
  InvitePreview,
  MILESTONE_EXAMPLES,
  MoneyInput,
  Rise,
  StepCard,
  U_BTN_WHITE,
  useOnboardingForm,
  WORK_CHOICES,
  WORK_FACE,
  WORK_ICON,
} from "@/components/app/onboarding";
import { COUNTRIES, COUNTRY_CODES, ONBOARDING_STEPS, WORK_TYPE_KEYS, WORK_TYPES } from "@/lib/milepay/constants";
import { formatPKR, toDateInput } from "@/lib/milepay/format";
import { useMilePaySelector, useNow, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { actions, completeOnboarding, createDemoInvitation, getSnapshot, updateProfile } from "@/lib/milepay/store";
import type { Contract, CountryCode, MilePayDB, User, WorkType } from "@/lib/milepay/types";

const STEPS = ONBOARDING_STEPS.client;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DAY = 86_400_000;
const DEFAULT_REVISIONS = 2;

interface InviteDraft {
  name: string;
  email: string;
  workType: WorkType | null;
  title: string;
  amount: number;
  due: string;
}

interface CForm {
  company: string;
  country: CountryCode;
  hiresFor: WorkType[];
  /** The contract on steps 1 and 2: an invitation to this client, or one this client created. */
  contractId: string;
  /** True when the invitation is a sample from a demo freelancer. */
  demoInvite?: boolean;
  invite: InviteDraft;
}

type Errors = Record<string, string>;

/** Work types a client picks for a freelancer (one word each, no "Other"). */
const FREELANCER_KINDS = WORK_CHOICES.filter((c) => c.value !== "other") as { value: WorkType; label: string }[];

function focusFirstInvalid() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('#main form [aria-invalid="true"]');
    if (!el) return;
    (el.tagName === "FIELDSET" ? el.querySelector<HTMLElement>("input:not([disabled])") : el)?.focus();
  });
}

/** The newest contract a freelancer sent this client that still needs an answer. */
function pendingInvite(db: MilePayDB, me: string): Contract | null {
  const mine = db.contracts.filter((c) => c.client === me && c.createdBy !== me);
  return mine.filter((c) => c.status === "pending").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
}

function useContract(contractId: string) {
  return useMilePaySelector(
    (s) => {
      const contract = contractId ? (s.db.contracts.find((c) => c.id === contractId) ?? null) : null;
      if (!contract) return null;
      const milestones = s.db.milestones.filter((m) => m.contract === contractId).sort((a, b) => a.n - b.n);
      return { contract, milestones, freelancer: s.db.users[contract.freelancer] ?? null };
    },
    [contractId],
  );
}

export function ClientOnboarding() {
  const { user } = useSession();
  if (!user || user.role !== "client") return null;
  return <Flow user={user} />;
}

function Flow({ user }: { user: User }) {
  const router = useRouter();
  const now = useNow();
  const { form, update, step, go, moved, discard } = useOnboardingForm<"client", CForm>((saved) => {
    const s = saved as Partial<CForm> & { name?: string };
    const invite = s.contractId === undefined ? pendingInvite(getSnapshot().db, user.id) : null;
    const hiresFor = s.hiresFor ?? user.hiresFor ?? (invite ? [invite.workType] : []);
    return {
      company: s.company ?? s.name ?? user.name,
      country: s.country ?? invite?.country ?? user.country ?? "US",
      hiresFor,
      contractId: s.contractId ?? invite?.id ?? "",
      demoInvite: s.demoInvite ?? false,
      invite: s.invite ?? { name: "", email: "", workType: hiresFor[0] ?? null, title: "", amount: 0, due: toDateInput(now + 14 * DAY) },
    };
  }, STEPS.length);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const current = useContract(form.contractId);

  const set = (patch: Partial<CForm>, clear: string[] = []) => {
    update(patch);
    if (clear.some((k) => errors[k])) setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !clear.includes(k))));
  };
  const fail = (e: Errors) => {
    setErrors(e);
    focusFirstInvalid();
  };
  const toStep = (to: number, patch?: Partial<CForm>) => {
    setErrors({});
    go(to, patch);
  };
  const finish = () => {
    setBusy(true);
    discard();
    completeOnboarding({ name: form.company.trim() || user.name, country: form.country, hiresFor: form.hiresFor });
    router.push(routes.dashboard);
  };

  /** A real invitation from a freelancer: its country is fixed by the contract. */
  const invitedBy = current && current.contract.createdBy !== user.id && !form.demoInvite ? current : null;
  const country: CountryCode = invitedBy ? invitedBy.contract.country : form.country;

  const common = {
    steps: STEPS,
    step,
    onBack: step > 0 ? () => toStep(step - 1) : undefined,
    continueLoading: busy,
    focusHeading: moved,
  };

  /* ---------------------------------------------------------------- step 0 */
  if (step === 0) {
    const onContinue = () => {
      if (!form.company.trim()) return fail({ company: "Add your company or your name" });
      updateProfile({ name: form.company.trim(), country, hiresFor: form.hiresFor });
      const patch: Partial<CForm> = { country };
      // A contract that no longer exists (demo reset): start over on step 1.
      if (form.contractId && !getSnapshot().db.contracts.some((c) => c.id === form.contractId)) Object.assign(patch, { contractId: "", demoInvite: false });
      // Nothing invited or created yet: the invite form follows the first "hires for" pick.
      if (!form.contractId && !form.invite.workType && form.hiresFor[0]) patch.invite = { ...form.invite, workType: form.hiresFor[0] };
      toStep(1, patch);
    };
    const kind = invitedBy?.contract.workType ?? form.hiresFor[0] ?? "designer";
    const face = invitedBy?.freelancer ? { name: invitedBy.freelancer.name, src: invitedBy.freelancer.avatar } : WORK_FACE[kind]!;
    return (
      <StepCard
        {...common}
        description={invitedBy ? `${invitedBy.freelancer?.name ?? "A freelancer"} invited you. First, your company.` : undefined}
        onContinue={onContinue}
        preview={
          <FlowPreview
            amount={invitedBy?.milestones[0]?.amount}
            client={{ name: form.company.trim() || "You" }}
            freelancer={face}
            title={invitedBy?.milestones[0]?.title ?? MILESTONE_EXAMPLES[kind][0]!}
          />
        }
        relationship
        title="What's your company called?"
      >
        <FieldGroup className="grid-cols-2 max-tablet:grid-cols-1">
          <Field error={errors.company} label="Company name">
            {(p) => <Input {...p} autoComplete="organization" onChange={(e) => set({ company: e.target.value }, ["company"])} placeholder="Acme Inc" value={form.company} />}
          </Field>
          <Field hint={invitedBy ? "Set by your contract" : undefined} label="Country">
            {(p) => (
              <Select
                {...p}
                autoComplete="country"
                disabled={!!invitedBy}
                onChange={(e) => set({ country: e.target.value as CountryCode })}
                options={COUNTRY_CODES.map((k) => ({ value: k, label: `${COUNTRIES[k].flag}  ${COUNTRIES[k].name}` }))}
                value={country}
              />
            )}
          </Field>
        </FieldGroup>
        <FieldGroup>
          <ChoiceCards
            columns={3}
            legend="What do you hire for?"
            multiple
            onValueChange={(hiresFor) => set({ hiresFor })}
            optional
            options={WORK_TYPE_KEYS.map((w) => {
              const Icon = WORK_ICON[w];
              return { value: w, label: HIRE_LABEL[w], media: <Icon /> };
            })}
            value={form.hiresFor}
          />
        </FieldGroup>
      </StepCard>
    );
  }

  /* ---------------------------------------------------------------- step 1 */
  if (step === 1) {
    if (form.contractId && current && current.contract.createdBy !== user.id) {
      return (
        <InvitationStep
          common={common}
          contractId={form.contractId}
          demo={!!form.demoInvite}
          finish={finish}
          goNext={() => toStep(2)}
          // Back from a sample: decline it (so it doesn't linger) and show the invite form again.
          onBack={
            form.demoInvite
              ? () => {
                  if (current.contract.status === "pending") actions.declineContract(current.contract.id);
                  toStep(1, { contractId: "", demoInvite: false });
                }
              : common.onBack
          }
        />
      );
    }
    if (form.contractId && current) {
      // Back from step 2 after creating the invite: the terms are fixed, so just show them.
      return <SentStep common={common} contractId={form.contractId} onContinue={() => toStep(2)} />;
    }
    return <InviteForm busy={busy} common={common} errors={errors} form={form} fail={fail} now={now} set={set} setBusy={setBusy} toStep={toStep} user={user} />;
  }

  /* ---------------------------------------------------------------- step 2 */
  if (current && current.contract.createdBy === user.id) {
    return <LinkStep common={common} contractId={form.contractId} finish={finish} />;
  }
  return <FundStep busy={busy} common={common} contractId={form.contractId} finish={finish} setBusy={setBusy} />;
}

type Common = {
  steps: readonly string[];
  step: number;
  onBack?: () => void;
  continueLoading?: boolean;
  focusHeading?: boolean;
};

/* ================================================================ step 1: invite your freelancer */

function InviteForm({
  common,
  form,
  set,
  errors,
  fail,
  now,
  busy,
  setBusy,
  toStep,
  user,
}: {
  common: Common;
  form: CForm;
  set: (patch: Partial<CForm>, clear?: string[]) => void;
  errors: Errors;
  fail: (e: Errors) => void;
  now: number;
  busy: boolean;
  setBusy: (b: boolean) => void;
  toStep: (to: number, patch?: Partial<CForm>) => void;
  user: User;
}) {
  const inv = form.invite;
  const setI = (patch: Partial<InviteDraft>, clear: string[] = []) => set({ invite: { ...inv, ...patch } }, [...clear, "form"]);
  const kind = inv.workType;
  const examples = MILESTONE_EXAMPLES[kind ?? "other"];
  const name = inv.name.trim();

  const create = () => {
    const e: Errors = {};
    if (!name) e.name = "Add your freelancer's name";
    if (!EMAIL.test(inv.email.trim())) e.email = "Add a valid email";
    else if (inv.email.trim().toLowerCase() === user.email) e.email = "That's your own email";
    if (!kind) e.work = "Pick the kind of work";
    if (!inv.title.trim()) e.title = "Name the first milestone";
    if (!(inv.amount > 0)) e.amount = "Add an amount";
    else if (inv.amount > 50_000_000) e.amount = "Up to PKR 50,000,000";
    if (!inv.due) e.due = "Pick a date";
    else if (inv.due < toDateInput(now)) e.due = "Pick a date from today on";
    if (Object.keys(e).length) return fail(e);
    setBusy(true);
    const r = actions.createContract({
      otherName: name,
      otherEmail: inv.email.trim(),
      workType: kind!,
      revisions: DEFAULT_REVISIONS,
      title: `${HIRE_LABEL[kind!]} for ${form.company.trim() || user.name}`.slice(0, 60),
      milestones: [{ title: inv.title.trim(), amount: inv.amount, due: inv.due }],
    });
    setBusy(false);
    if (!r.ok || !r.data) return fail({ form: r.note || "Couldn't create the invite. Try again." });
    toStep(2, { contractId: r.data.id, demoInvite: false });
  };

  const sample = () => {
    if (!kind) return fail({ work: "Pick the kind of work first" });
    const r = createDemoInvitation(kind);
    if (!r.ok || !r.data) return fail({ form: r.note || "Couldn't load a sample invitation" });
    toStep(1, { contractId: r.data.id, demoInvite: true });
  };

  return (
    <StepCard
      {...common}
      continueLabel="Create invite link"
      description="You lock the money after they accept."
      onContinue={create}
      preview={
        <ContractPreview
          milestone={{ title: inv.title.trim(), amount: inv.amount, due: inv.due }}
          now={now}
          other={{ name, src: undefined, role: "freelancer" }}
          revisions={DEFAULT_REVISIONS}
          status="draft"
          statusText={`You lock it after ${name || "they"} accept${name ? "s" : ""}`}
          titleHint={examples[0]}
          work={kind ? WORK_TYPES[kind].person : undefined}
        />
      }
      secondary={
        <button className={U_BTN_WHITE} disabled={busy} onClick={sample} type="button">
          Try a sample invitation
        </button>
      }
      title="Invite your freelancer"
    >
      <FieldGroup className="grid-cols-2 max-tablet:grid-cols-1">
        <Field error={errors.name} label="Freelancer's name">
          {(p) => <Input {...p} autoComplete="off" onChange={(e) => setI({ name: e.target.value }, ["name"])} placeholder="Sana Malik" value={inv.name} />}
        </Field>
        <Field error={errors.email} label="Their email">
          {(p) => (
            <Input {...p} autoComplete="off" inputMode="email" onChange={(e) => setI({ email: e.target.value }, ["email"])} placeholder="sana@example.com" type="email" value={inv.email} />
          )}
        </Field>
      </FieldGroup>
      <FieldGroup>
        <ChoiceCards
          columns={3}
          error={errors.work}
          legend="They are a"
          onValueChange={(workType) => setI({ workType }, ["work"])}
          options={FREELANCER_KINDS.map(({ value, label }) => {
            const Icon = WORK_ICON[value];
            return { value, label, media: <Icon /> };
          })}
          value={kind}
        />
      </FieldGroup>
      <FieldGroup className="grid-cols-2 max-tablet:grid-cols-1">
        <Field className="col-span-2 max-tablet:col-span-1" error={errors.title} label="First milestone">
          {(p) => <Input {...p} maxLength={60} onChange={(e) => setI({ title: e.target.value }, ["title"])} placeholder={examples[0]} value={inv.title} />}
        </Field>
        <Field error={errors.amount} label="Amount">
          {(p) => <MoneyInput {...p} onValueChange={(amount) => setI({ amount }, ["amount"])} placeholder="150,000" value={inv.amount} />}
        </Field>
        <Field error={errors.due} label="Due">
          {(p) => <Input {...p} min={toDateInput(now)} onChange={(e) => setI({ due: e.target.value }, ["due"])} type="date" value={inv.due} />}
        </Field>
      </FieldGroup>
      {errors.form ? (
        <Rise>
          <FormError>{errors.form}</FormError>
        </Rise>
      ) : null}
    </StepCard>
  );
}

/** Back on step 1 after creating the invite. */
function SentStep({ common, contractId, onContinue }: { common: Common; contractId: string; onContinue: () => void }) {
  const data = useContract(contractId);
  const now = useNow();
  const first = data?.milestones[0];
  const fName = data?.freelancer?.name ?? "Your freelancer";
  return (
    <StepCard
      {...common}
      onContinue={onContinue}
      preview={
        <ContractPreview
          milestone={{ title: first?.title ?? "", amount: first?.amount ?? 0, due: first?.due }}
          now={now}
          other={{ name: fName, role: "freelancer" }}
          revisions={data?.contract.revisions}
          status="waiting_accept"
          statusText={`Waiting for ${fName} to accept`}
          work={data ? WORK_TYPES[data.contract.workType].person : undefined}
        />
      }
      title={`Your invite to ${fName} is ready`}
    />
  );
}

/* ================================================================ step 1: invited */

function InvitationStep({
  common,
  contractId,
  demo,
  goNext,
  finish,
  onBack,
}: {
  common: Common;
  contractId: string;
  demo: boolean;
  goNext: () => void;
  finish: () => void;
  onBack?: () => void;
}) {
  const invite = useContract(contractId);
  const now = useNow();
  const [declining, setDeclining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!invite) return null;

  const { contract, milestones, freelancer } = invite;
  const fName = freelancer?.name ?? "Your freelancer";
  const pending = contract.status === "pending";
  const total = milestones.reduce((s, m) => s + m.amount, 0);
  const work = WORK_TYPES[contract.workType];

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
      description={
        pending ? (demo ? "A sample from a demo freelancer. Accepting charges nothing." : "Accepting charges nothing.") : contract.status === "active" ? "You accepted these terms." : "You declined this contract."
      }
      onBack={onBack}
      onContinue={accept}
      preview={
        <InvitePreview
          from={{ name: fName, src: freelancer?.avatar }}
          fromRole="freelancer"
          sent={false}
          title={contract.title}
          total={total}
        />
      }
      secondary={
        pending && !declining ? (
          <button className={U_BTN_WHITE} onClick={() => setDeclining(true)} type="button">
            Decline
          </button>
        ) : null
      }
      title={`${fName} invited you`}
      variant={`${contractId}${declining ? "-declining" : ""}`}
    >
      <ContractSummary
        contract={contract}
        from={freelancer}
        fromRole="freelancer"
        line={`${contract.revisions} revision${contract.revisions === 1 ? "" : "s"} per milestone · ${work.label}: you see a protected preview until you approve.`}
        milestones={milestones}
        now={now}
      />
      {declining ? <DeclineBox contractId={contract.id} onCancel={() => setDeclining(false)} onDone={finish} otherName={fName} placeholder="The dates don't work for us" /> : null}
      {error ? (
        <Rise>
          <FormError>{error}</FormError>
        </Rise>
      ) : null}
    </StepCard>
  );
}

/* ================================================================ step 2: you invited */

function LinkStep({ common, contractId, finish }: { common: Common; contractId: string; finish: () => void }) {
  const data = useContract(contractId);
  const now = useNow();
  const [origin] = useState(() => window.location.origin);
  if (!data) return null;
  const { contract, milestones, freelancer } = data;
  const fName = freelancer?.name ?? "Your freelancer";
  const first = milestones[0];
  const accepted = contract.status === "active";
  const link = origin + routes.invite(contract.id, "freelancer", freelancer?.email);
  return (
    <StepCard
      {...common}
      continueLabel="Go to dashboard"
      description={accepted ? `${fName} accepted. Lock the first milestone from your dashboard.` : `You lock the money after ${fName} accepts.`}
      onContinue={finish}
      preview={
        <ContractPreview
          milestone={{ title: first?.title ?? "", amount: first?.amount ?? 0, due: first?.due }}
          now={now}
          other={{ name: fName, src: freelancer?.avatar, role: "freelancer" }}
          revisions={contract.revisions}
          status={accepted ? "waiting_lock" : "waiting_accept"}
          statusText={accepted ? "Ready for you to lock" : `Waiting for ${fName} to accept`}
          work={WORK_TYPES[contract.workType].person}
        />
      }
      title={`Send ${fName} this link`}
    >
      <FieldGroup>
        <CopyField label="Invite link" value={link} />
      </FieldGroup>
    </StepCard>
  );
}

/* ================================================================ step 2: you were invited */

function FundStep({ common, contractId, finish, busy, setBusy }: { common: Common; contractId: string; finish: () => void; busy: boolean; setBusy: (b: boolean) => void }) {
  const invite = useContract(contractId);
  const now = useNow();
  const [error, setError] = useState<string | null>(null);
  const m1 = invite?.milestones[0];
  const active = invite?.contract.status === "active";
  const funded = !!m1 && m1.state !== "draft";
  const fName = invite?.freelancer?.name ?? "The freelancer";
  const total = invite?.milestones.reduce((s, m) => s + m.amount, 0) ?? 0;

  const fund = () => {
    if (!m1) return finish();
    setBusy(true);
    const r = actions.fund(m1.id);
    if (!r.ok) {
      setBusy(false);
      return setError(r.note);
    }
    // Let the lock close before leaving (instantly with reduced motion).
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(finish, reduce ? 0 : 1100);
  };
  const acceptNow = () => {
    if (!invite) return;
    const r = actions.acceptContract(invite.contract.id);
    if (!r.ok) setError(r.note);
  };

  const canFund = active && !!m1 && !funded;
  return (
    <StepCard
      {...common}
      continueLabel={canFund ? `Lock ${formatPKR(m1!.amount)}` : "Go to dashboard"}
      description={
        funded
          ? "It stays locked until you approve the work."
          : active
            ? `${fName} starts once it's locked. Released only when you approve.`
            : invite?.contract.status === "pending"
              ? "Accept the terms first, or do it later."
              : "Nothing to lock yet."
      }
      onContinue={canFund ? fund : finish}
      preview={
        m1 ? (
          <ContractPreview
            milestone={{ title: m1.title, amount: m1.amount, due: m1.due }}
            more={(invite?.milestones.length ?? 1) - 1}
            now={now}
            other={{ name: fName, src: invite?.freelancer?.avatar, role: "freelancer" }}
            revisions={invite?.contract.revisions}
            status={funded ? "locked" : "waiting_lock"}
            statusText={funded ? "Locked" : "Not locked yet"}
            total={total}
            work={invite ? WORK_TYPES[invite.contract.workType].person : undefined}
          />
        ) : (
          <ContractPreview milestone={{ title: "", amount: 0 }} other={{ name: "", role: "freelancer" }} status="draft" statusText="Nothing to lock yet" />
        )
      }
      secondary={
        canFund && !busy ? (
          <button className={U_BTN_WHITE} onClick={finish} type="button">
            Do it later
          </button>
        ) : !active && invite?.contract.status === "pending" ? (
          <button className={U_BTN_WHITE} onClick={acceptNow} type="button">
            Accept terms
          </button>
        ) : null
      }
      title={funded ? "First milestone locked" : "Lock the first milestone?"}
    >
      {error ? (
        <Rise>
          <FormError>{error}</FormError>
        </Rise>
      ) : null}
    </StepCard>
  );
}
