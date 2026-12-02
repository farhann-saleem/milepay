// Onboarding-only icons: one per work type, one per payout method, plus platform logos.
// Same recipe as ../icons.tsx (Lucide-style, 24px grid, 2px stroke, currentColor, decorative).
import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn } from "@/lib/cn";
import { PLATFORMS } from "@/lib/milepay/constants";
import type { PayoutMethod, Platform, WorkType } from "@/lib/milepay/types";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="24"
      {...props}
    >
      {children}
    </svg>
  );
}

export const CodeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
  </Icon>
);
export const PenToolIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M15.7 21.3a1 1 0 0 1-1.4 0l-1.6-1.6a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4Z" />
    <path d="m18 13-1.4-6.9a1 1 0 0 0-.7-.8L3.2 2a.5.5 0 0 0-.6.6L6 15.1a1 1 0 0 0 .8.7L13.6 17.4" />
    <path d="m2.3 2.3 7.3 7.3" />
    <circle cx="11" cy="11" r="2" />
  </Icon>
);
export const FeatherIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12.67 19a2 2 0 0 0 1.41-.59l6.33-6.34a6 6 0 0 0-8.48-8.48l-6.34 6.33A2 2 0 0 0 5 11.33V19Z" />
    <path d="M16 8 2 22M17.5 15H9" />
  </Icon>
);
export const FilmIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect height="18" rx="2" width="18" x="3" y="3" />
    <path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4" />
  </Icon>
);
export const MegaphoneIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m3 11 18-5v12L3 14v-3Z" />
    <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
  </Icon>
);
export const CameraIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z" />
    <circle cx="12" cy="13" r="3" />
  </Icon>
);
export const ShapesIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8.3 10a.7.7 0 0 1-.63-1.06l3.7-6.04a.7.7 0 0 1 1.23 0l3.7 6.04A.7.7 0 0 1 15.7 10Z" />
    <rect height="7" rx="1" width="7" x="3" y="14" />
    <circle cx="17.5" cy="17.5" r="3.5" />
  </Icon>
);
export const BankIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l8 5H4Z" />
  </Icon>
);
export const GlobeIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" />
  </Icon>
);
export const PhoneIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect height="20" rx="2" width="14" x="5" y="2" />
    <path d="M12 18h.01" />
  </Icon>
);
export const UserIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="8" r="5" />
    <path d="M20 21a8 8 0 0 0-16 0" />
  </Icon>
);
export const BuildingIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect height="20" rx="2" width="16" x="4" y="2" />
    <path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
  </Icon>
);
export const LinkIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </Icon>
);
export const MailIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect height="16" rx="2" width="20" x="2" y="4" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </Icon>
);
export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Icon>
);
export const EyeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
export const WalletIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
    <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
  </Icon>
);
export const ArrowRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </Icon>
);

/** Work-type chooser keys: the 6 delivery models plus "other". */
export type WorkChoice = WorkType | "other";

export const WORK_ICON: Record<WorkChoice, ComponentType<IconProps>> = {
  developer: CodeIcon,
  designer: PenToolIcon,
  writer: FeatherIcon,
  video: FilmIcon,
  marketer: MegaphoneIcon,
  photographer: CameraIcon,
  other: ShapesIcon,
};

export const PAYOUT_ICON: Record<PayoutMethod, ComponentType<IconProps>> = {
  bank: BankIcon,
  payoneer: GlobeIcon,
  jazzcash: PhoneIcon,
};

/** Monograms for platforms without a logo file (Upwork, Fiverr). */
const MONOGRAM: Partial<Record<Platform, string>> = { upwork: "Up", fiverr: "fi" };

/** A platform's logo in a round chip (file from /milepay/logos, or a monogram). */
export function PlatformLogo({ platform, size = 32, className }: { platform: Platform; size?: number; className?: string }) {
  const info = PLATFORMS[platform];
  const inner = Math.round(size * 0.5);
  return (
    <span
      aria-hidden="true"
      className={cn("grid shrink-0 place-items-center rounded-full bg-hp-raised shadow-hp-raised", className)}
      style={{ width: size, height: size }}
    >
      {info.icon ? (
        <img
          alt=""
          className={cn((platform === "github" || platform === "x") && "invert dark:invert-0")}
          height={inner}
          src={info.icon}
          style={{ width: inner, height: inner }}
          width={inner}
        />
      ) : (
        <span className="font-display text-hp-ink" style={{ fontSize: Math.round(size * 0.38), lineHeight: 1 }}>
          {MONOGRAM[platform] ?? info.label.slice(0, 2)}
        </span>
      )}
    </span>
  );
}
