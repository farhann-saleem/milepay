// Plain one-word names and example text per work type, so onboarding never assumes video.
import type { WorkType } from "@/lib/milepay/types";
import type { WorkChoice } from "./icons";

/** The work type chooser: 6 kinds of work plus Other, one word each. */
export const WORK_CHOICES: { value: WorkChoice; label: string }[] = [
  { value: "developer", label: "Developer" },
  { value: "designer", label: "Designer" },
  { value: "writer", label: "Writer" },
  { value: "video", label: "Video editor" },
  { value: "marketer", label: "Marketer" },
  { value: "photographer", label: "Photographer" },
  { value: "other", label: "Other" },
];

/** One word for what a client hires for. */
export const HIRE_LABEL: Record<WorkType, string> = {
  developer: "Development",
  designer: "Design",
  writer: "Writing",
  video: "Video",
  marketer: "Marketing",
  photographer: "Photos",
};

/** Example milestone titles (placeholders) per work type. */
export const MILESTONE_EXAMPLES: Record<WorkChoice, string[]> = {
  developer: ["Landing page", "Admin dashboard", "Launch and handover"],
  designer: ["Logo and brand kit", "Website screens", "Social templates"],
  writer: ["Blog articles", "Website copy", "Final edit"],
  video: ["Product video", "Short clips", "Final cut"],
  marketer: ["Ad campaign setup", "First month of ads", "Campaign report"],
  photographer: ["Product photos", "Edited gallery", "Lifestyle shoot"],
  other: ["First delivery", "Second delivery", "Final delivery"],
};

/** For "Other": how the work is handed over, which decides how it is previewed before payment. */
export const HANDOVER: { value: WorkType; label: string }[] = [
  { value: "writer", label: "Documents" },
  { value: "designer", label: "Design files" },
  { value: "developer", label: "Code or a website" },
  { value: "photographer", label: "Photos" },
  { value: "video", label: "Video or audio" },
  { value: "marketer", label: "Reports and creatives" },
];
