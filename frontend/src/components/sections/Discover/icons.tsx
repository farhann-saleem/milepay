// Lucide icons used by the /architecture preview, inlined (same SVG lucide-react renders).
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

function Lucide({ name, className, strokeWidth = 2, children }: { name: string; className?: string; strokeWidth?: number; children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("lucide", `lucide-${name}`, className)}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

type IconProps = { className?: string; strokeWidth?: number };

export const UserIcon = (p: IconProps) => (
  <Lucide name="user" {...p}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Lucide>
);

export const FlagIcon = (p: IconProps) => (
  <Lucide name="milestone" {...p}>
    <path d="M12 13v8" />
    <path d="M12 3v3" />
    <path d="M4 6a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h13a2 2 0 0 0 1.152-.365l3.424-2.317a1 1 0 0 0 0-1.635l-3.424-2.318A2 2 0 0 0 17 6z" />
  </Lucide>
);

export const ArrowUpIcon = (p: IconProps) => (
  <Lucide name="arrow-up" {...p}>
    <path d="m5 12 7-7 7 7" />
    <path d="M12 19V5" />
  </Lucide>
);

export const ArrowRightIcon = (p: IconProps) => (
  <Lucide name="arrow-right" {...p}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </Lucide>
);

export const CheckIcon = (p: IconProps) => (
  <Lucide name="check" {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Lucide>
);

export const BanIcon = (p: IconProps) => (
  <Lucide name="ban" {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="m4.9 4.9 14.2 14.2" />
  </Lucide>
);

export const RouteIcon = (p: IconProps) => (
  <Lucide name="route" {...p}>
    <circle cx="6" cy="19" r="3" />
    <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
    <circle cx="18" cy="5" r="3" />
  </Lucide>
);

export const ActivityIcon = (p: IconProps) => (
  <Lucide name="activity" {...p}>
    <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
  </Lucide>
);

export const ShieldIcon = (p: IconProps) => (
  <Lucide name="shield-check" {...p}>
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <path d="m9 12 2 2 4-4" />
  </Lucide>
);
