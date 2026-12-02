"use client";

// The first-time state of each signed-in page, written once per page and role. Shown when the
// account has nothing there yet (a fresh sign up, or a page with no rows).
import { useState } from "react";
import { useNow, useSession } from "@/lib/milepay/hooks";
import { FirstTime, type FtAction, type HeroProps, type HowRow } from "./FirstTime";
import { useNewContract } from "./NewContract";
import {
  ChainMini,
  ContractMini,
  HERO_FACES,
  MilestoneCardPreview,
  MilestonesMini,
  MoneyListPreview,
  PeoplePreview,
  ReleaseMini,
  RoomPreview,
} from "./previews";

export type FirstTimePage = "dashboard" | "milestones" | "people" | "inbox" | "ledger" | "payments";

export function PageFirstTime({ page }: { page: FirstTimePage }) {
  const { user } = useSession();
  const now = useNow();
  const { open, sampleInvitation } = useNewContract();
  const [note, setNote] = useState<string | null>(null);
  if (!user) return null;
  const client = user.role === "client";

  const newContract: FtAction = { label: client ? "Invite a freelancer" : "New contract", onClick: open };
  const sample: FtAction = {
    label: "Try a sample invitation",
    onClick: () => {
      const r = sampleInvitation();
      setNote(r.ok ? null : r.note);
    },
  };

  const how: HowRow[] = [
    {
      preview: <ContractMini now={now} user={user} />,
      title: "Agree the milestones once.",
      sub: "Each one has a price, a date and its revisions.",
    },
    {
      preview: <MilestonesMini user={user} />,
      title: "Money is locked before work starts.",
      sub: client ? "You fund each milestone into escrow first." : "Your client funds each milestone into escrow first.",
    },
    {
      preview: <ReleaseMini user={user} />,
      title: "Approval releases it, tax worked out.",
      sub: client ? "You get a receipt; the freelancer gets paid." : "The net lands in your ledger with a receipt.",
    },
  ];

  let hero: HeroProps;
  let rows: HowRow[] | undefined = how;
  let dark: { title: string; sub: string; action: FtAction } | undefined;

  switch (page) {
    case "dashboard":
    case "milestones":
      hero = {
        preview: <MilestoneCardPreview now={now} user={user} />,
        faces: HERO_FACES,
        title: page === "dashboard" ? "Your first contract" : "Your first milestone",
        lead: client
          ? "You lock the money first. It is released only when you approve the work."
          : "Your client locks the money before you start. Approving the work releases it.",
        steps: client
          ? ["Invite your freelancer with the milestones", "Lock the first milestone in escrow", "Review the work, then approve to release"]
          : ["Add your client and the milestones", "Your client locks the first milestone", "Submit the work; approval pays you"],
        primary: newContract,
        secondary: client ? sample : undefined,
      };
      dark = client
        ? { title: "See the whole flow", sub: "A sample invitation, start to finish. Nothing is charged.", action: { label: "Try a sample invitation", onClick: sample.onClick } }
        : { title: "Invite your client", sub: "They get a link, accept the terms and fund the first milestone.", action: { label: "New contract", onClick: open } };
      break;
    case "people":
      hero = {
        layout: "split",
        preview: <PeoplePreview user={user} />,
        title: client ? "Your first freelancer" : "Your first client",
        lead: client
          ? "Each freelancer gets a page with their contracts, escrow and payouts."
          : "Each client gets a page with their contracts, escrow and payouts.",
        steps: client
          ? ["Invite a freelancer with a contract", "Lock the first milestone", "Their totals and history show up here"]
          : ["Send a contract to your client", "They accept and lock the first milestone", "Their totals and history show up here"],
        primary: newContract,
        secondary: client ? sample : undefined,
      };
      break;
    case "inbox":
      hero = {
        preview: <RoomPreview now={now} user={user} />,
        title: client ? "Every freelancer gets a room here" : "Every client gets a room here",
        lead: client
          ? "What you agreed, handed in and approved, in one place per freelancer."
          : "What you agreed, handed in and got approved, in one place per client.",
        steps: client
          ? ["Invite a freelancer", "The room opens with the milestones", "Review the work and approve it here"]
          : ["Send a contract to a client", "The room opens with the milestones", "Hand in the work and get approval here"],
        primary: newContract,
        secondary: client ? sample : undefined,
      };
      rows = undefined;
      break;
    case "ledger":
      hero = {
        preview: <MoneyListPreview kind="ledger" user={user} />,
        title: "Every rupee, accounted for",
        lead: "Every lock and release lands here as a row, with the tax worked out.",
        steps: ["Your client locks a milestone", "Approval releases it with the tax", "Download the rows for your tax return"],
        primary: newContract,
      };
      rows = [
        how[2]!,
        { preview: <ChainMini />, title: "A log nobody can edit.", sub: "Each row is chained to the last by a SHA256 hash." },
      ];
      break;
    case "payments":
      hero = {
        preview: <MoneyListPreview kind="payments" user={user} />,
        title: "Every rupee, accounted for",
        lead: "Every lock and release lands here as a row, with a receipt.",
        steps: ["Lock the money for a milestone", "The freelancer hands in the work", "You approve and they get paid"],
        primary: newContract,
        secondary: sample,
      };
      rows = [how[1]!, how[2]!];
      break;
  }

  return (
    <div className="grid gap-4">
      <FirstTime dark={dark} hero={hero} how={rows} />
      {note ? (
        <p className="m-0 text-[13px] leading-5 text-destructive-foreground" role="alert">
          {note}
        </p>
      ) : null}
    </div>
  );
}
