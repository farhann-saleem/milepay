"use client";

// /milestones/[id]: the heart of the demo. Header + stepper, the protected deliverable preview
// for its work type, role-specific actions, revisions and change requests, the server-side tax
// breakdown and the hash-chained log. Everything reads useMilestone(id) (live across tabs) and
// changes things only through the engine (actions.* / api()).
import { use, useEffect, useRef } from "react";
import { Button } from "@/components/app/Button";
import { ErrorState } from "@/components/app/EmptyState";
import { ActionsPanel, ActivityLog, DeliverablePreview, MilestoneHeader, RevisionPanel, TaxPanel } from "@/components/app/milestone";
import { useMilestone, useSession } from "@/lib/milepay/hooks";
import { routes } from "@/lib/milepay/routes";
import { api } from "@/lib/milepay/store";

export function MilestoneView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useSession();
  const d = useMilestone(id);

  // Open the milestone through the API once per visit, so the request feed on /architecture
  // shows it (200 for a party, 404 from row-level security for anyone else).
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!user || opened.current === `${user.id}:${id}`) return;
    opened.current = `${user.id}:${id}`;
    api("GET", `/milestones/${id}`);
  }, [id, user]);

  if (!user) return null;
  if (!d)
    return (
      <ErrorState
        action={<Button href={routes.dashboard}>Back to dashboard</Button>}
        body="Row level security hid this milestone: it doesn't exist or isn't on one of your contracts (404)."
        title="Milestone not found"
      />
    );

  return (
    <div className="grid gap-6">
      <MilestoneHeader d={d} />
      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] desktop:items-start">
        {/* Left column on wide screens; on narrow screens its children interleave with the side column via `order`. */}
        <div className="contents desktop:col-start-1 desktop:row-start-1 desktop:grid desktop:min-w-0 desktop:gap-6">
          <div className="order-1 min-w-0">
            <DeliverablePreview d={d} />
          </div>
          <div className="order-3 min-w-0">
            <ActivityLog d={d} />
          </div>
        </div>
        <div className="order-2 grid min-w-0 gap-6 desktop:col-start-2 desktop:row-start-1">
          <ActionsPanel d={d} />
          <RevisionPanel d={d} />
          <TaxPanel d={d} />
        </div>
      </div>
    </div>
  );
}
