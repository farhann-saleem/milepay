import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import { STATE_HINT, STATE_LABEL } from "@/lib/milepay/constants";
import type { MilestoneState } from "@/lib/milepay/types";
import { TONE } from "./styles";
import { CircleCheckIcon, DashedCircleIcon, LockIcon, SnowflakeIcon, UnlockIcon, UploadIcon } from "./icons";

type Status = MilestoneState | "disputed" | "pending" | "declined";

const STATUS: Record<Status, { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string; hint: string }> = {
  draft: { label: STATE_LABEL.draft, Icon: DashedCircleIcon, tone: "text-hp-muted", hint: STATE_HINT.draft },
  funded: { label: STATE_LABEL.funded, Icon: LockIcon, tone: TONE.escrow.text, hint: STATE_HINT.funded },
  submitted: { label: STATE_LABEL.submitted, Icon: UploadIcon, tone: TONE.review.text, hint: STATE_HINT.submitted },
  approved: { label: STATE_LABEL.approved, Icon: CircleCheckIcon, tone: TONE.released.text, hint: STATE_HINT.approved },
  released: { label: STATE_LABEL.released, Icon: UnlockIcon, tone: TONE.released.text, hint: STATE_HINT.released },
  disputed: { label: "Disputed", Icon: SnowflakeIcon, tone: TONE.danger.text, hint: "A dispute froze the money in escrow until it's resolved." },
  pending: { label: "Waiting for acceptance", Icon: DashedCircleIcon, tone: "text-hp-muted", hint: "The contract is not accepted yet." },
  declined: { label: "Declined", Icon: DashedCircleIcon, tone: "text-hp-muted", hint: "The contract was declined." },
};

/**
 * Milestone status as an icon + plain text (MilePay uses no pills). A disputed milestone shows
 * "Disputed" (its state stays underneath: pass `showState` to add "· Funded").
 *
 * ```tsx
 * <StatusText state={m.state} disputed={m.disputed} />
 * ```
 */
export function StatusText({
  state,
  disputed,
  showState,
  className,
  label,
}: {
  state: Status;
  disputed?: boolean;
  /** With `disputed`, also say which state is frozen. */
  showState?: boolean;
  className?: string;
  /** Override the text (keeps the icon and tone). */
  label?: string;
}) {
  const key: Status = disputed ? "disputed" : state;
  const { Icon, tone, hint } = STATUS[key];
  const text = label ?? STATUS[key].label + (disputed && showState ? ` · ${STATUS[state].label}` : "");
  return (
    <span className={cn("inline-flex items-center gap-1.5 [baseline-source:last] text-[13px] leading-5 font-medium whitespace-nowrap", tone, className)} title={hint}>
      <Icon className="size-3.5 shrink-0" strokeWidth={2.25} />
      {text}
    </span>
  );
}
