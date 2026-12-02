// Extra line icons for the app shell and first-time states (Lucide style, 24px grid,
// currentColor, decorative: give the parent an accessible name).
import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: P & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width="24"
      {...props}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p: P) => (
  <Icon {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
  </Icon>
);
export const FlagIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4 22V4" />
    <path d="M4 4h13l-2 4 2 4H4" />
  </Icon>
);
export const AtIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
  </Icon>
);
export const MailIcon = (p: P) => (
  <Icon {...p}>
    <rect height="16" rx="2" width="20" x="2" y="4" />
    <path d="m22 7-10 6L2 7" />
  </Icon>
);
export const LedgerIcon = (p: P) => (
  <Icon {...p}>
    <path d="M6 2h12a1 1 0 0 1 1 1v18l-3-2-2 2-2-2-2 2-2-2-3 2V3a1 1 0 0 1 1-1Z" />
    <path d="M9 7h6M9 11h6M9 15h4" />
  </Icon>
);
export const WalletIcon = (p: P) => (
  <Icon {...p}>
    <rect height="14" rx="2" width="20" x="2" y="5" />
    <path d="M2 10h20" />
    <path d="M6 15h2" />
  </Icon>
);
export const StackIcon = (p: P) => (
  <Icon {...p}>
    <path d="m12 2 10 5-10 5L2 7l10-5Z" />
    <path d="m2 17 10 5 10-5" />
    <path d="m2 12 10 5 10-5" />
  </Icon>
);
export const MenuIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
);
export const InfoIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <path d="M12 8h.01" />
  </Icon>
);
export const ChevronRight = (p: P) => (
  <Icon {...p}>
    <path d="m9 6 6 6-6 6" />
  </Icon>
);
export const ChevronUpDown = (p: P) => (
  <Icon {...p}>
    <path d="m7 15 5 5 5-5" />
    <path d="m7 9 5-5 5 5" />
  </Icon>
);
export const CalendarSmall = (p: P) => (
  <Icon {...p}>
    <rect height="18" rx="2" width="18" x="3" y="4" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icon>
);

/** unfair's blue "agent" mark: a plus with a small plus, filled. */
export function SparkMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="currentColor" height="24" viewBox="0 0 24 24" width="24">
      <path d="M8.2 6h3.2v5.2h5.2v3.2h-5.2v5.2H8.2v-5.2H3v-3.2h5.2V6Z" />
      <path d="M17.3 1.5h1.9v2.9h2.9v1.9h-2.9v2.9h-1.9V6.3h-2.9V4.4h2.9V1.5Z" />
    </svg>
  );
}

/** Blue filled check circle (the rail's "done" mark). */
export function CheckDot({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} height="18" viewBox="0 0 18 18" width="18">
      <circle cx="9" cy="9" fill="var(--u-blue)" r="9" />
      <path d="m5.4 9.2 2.4 2.4 4.8-5" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

/** Empty circle (the rail's "next" mark). */
export function OpenDot({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} height="18" viewBox="0 0 18 18" width="18">
      <circle cx="9" cy="9" fill="none" r="8.25" stroke="var(--u-muted)" strokeOpacity="0.6" strokeWidth="1.5" />
    </svg>
  );
}
