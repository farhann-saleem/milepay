"use client";

// Decline an invitation, with a short optional reason. The reason travels with the decline: the
// engine keeps it on the contract and in the activity log, which the other side sees.
import { useState } from "react";
import { cn } from "@/lib/cn";
import { actions } from "@/lib/milepay/store";
import { Field, Textarea } from "../Field";
import { U_BTN_WHITE } from "../kit/tokens";
import { Rise } from "./motion";
import { FormError } from "./OnboardingStep";

export function declineInvitation(contractId: string, reason: string) {
  return actions.declineContract(contractId, reason.trim() || undefined);
}

/** The decline box shown under an invitation: reason (optional), Decline, Cancel. */
export function DeclineBox({
  contractId,
  otherName,
  placeholder,
  onDone,
  onCancel,
}: {
  contractId: string;
  otherName: string;
  placeholder: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const decline = () => {
    setBusy(true);
    const r = declineInvitation(contractId, reason);
    if (!r.ok) {
      setBusy(false);
      return setError(r.note);
    }
    onDone();
  };
  return (
    <Rise className="grid gap-3">
      <Field label={`Tell ${otherName} why`} optional>
        {(p) => (
          <Textarea
            {...p}
            autoFocus
            className="min-h-20"
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder={placeholder}
            value={reason}
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-2.5">
        <button className={cn(U_BTN_WHITE, "text-destructive-foreground")} disabled={busy} onClick={decline} type="button">
          Decline contract
        </button>
        <button className={U_BTN_WHITE} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
      <FormError>{error}</FormError>
    </Rise>
  );
}
