// Copy for first-time previews, by work type (never assume video). The words follow what the
// user does (freelancer) or what they hire for (client).
import type { User, WorkType } from "@/lib/milepay/types";

export type WorkKey = WorkType | "other";

export interface WorkCopy {
  /** The contract's name in previews. */
  project: string;
  /** Three milestones, in order. */
  milestones: [string, string, string];
  /** What the freelancer says when handing in work. */
  handIn: string;
  /** What unlocks on release, short. */
  unlocks: string;
  /** An example revision note (placeholder in "What should change?"). */
  fix: string;
}

export const WORK_COPY: Record<WorkKey, WorkCopy> = {
  developer: {
    project: "Store rebuild",
    milestones: ["Checkout API on staging", "Admin dashboard", "Production handover"],
    handIn: "Staging link is ready for review",
    unlocks: "Repo transfer",
    fix: "Fix the export timeout on large files",
  },
  designer: {
    project: "Brand refresh",
    milestones: ["Landing page screens", "Mobile app screens", "Source files"],
    handIn: "Screens are ready in Figma",
    unlocks: "Source files",
    fix: "Make the logo bigger on the mobile header",
  },
  writer: {
    project: "Content plan",
    milestones: ["Five blog articles", "Website copy", "Final documents"],
    handIn: "First draft is ready to read",
    unlocks: "Full documents",
    fix: "Shorten the intro and add the client quotes",
  },
  video: {
    project: "Launch film",
    milestones: ["Launch video edit", "Shorts pack", "Master files"],
    handIn: "Preview cut is ready to watch",
    unlocks: "Master file",
    fix: "Tighten the intro and fix the caption typo at 02:14",
  },
  marketer: {
    project: "Growth campaign",
    milestones: ["October ad campaign", "Creatives pack", "Final report"],
    handIn: "Campaign report is ready",
    unlocks: "Full report",
    fix: "Add last week's numbers to the report",
  },
  photographer: {
    project: "Spring catalogue",
    milestones: ["Product shoot, 40 photos", "Lifestyle set", "Full size gallery"],
    handIn: "Gallery preview is ready",
    unlocks: "Full size gallery",
    fix: "Brighten the shots in the lifestyle set",
  },
  other: {
    project: "New project",
    milestones: ["First milestone", "Second milestone", "Final handover"],
    handIn: "Work is ready for review",
    unlocks: "Final files",
    fix: "Fix the small issues in the first part",
  },
};

/** The work type that previews should follow for this user. */
export function workKeyOf(user: User | null): WorkKey {
  if (!user) return "other";
  if (user.role === "freelancer") return user.workType ?? "other";
  return user.hiresFor?.[0] ?? "other";
}

export const workCopyOf = (user: User | null) => WORK_COPY[workKeyOf(user)];
