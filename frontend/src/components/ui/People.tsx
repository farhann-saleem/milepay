// The homepage's demo cast: one photo per person, one drawn mark per client company, and the
// agency's team stack. Every section uses these so the same person or company always looks the
// same. Photos are `public/milepay/avatars/*.webp` (512×512); the marks are original SVG.
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export type CompanyKey =
  | "northwind"
  | "lumen"
  | "karachi-threads"
  | "editside"
  | "brightside"
  | "falcon-ridge"
  | "nordlicht"
  | "chai";

export type Person = {
  name: string;
  first: string;
  side: "Client" | "Freelancer";
  title: string;
  company?: CompanyKey;
  src: string;
};

const photo = (file: string) => `/milepay/avatars/${file}.webp`;

/** Names and companies match the demo data in `src/lib/milepay/seed.ts`. */
export const people = {
  sara: { name: "Sara Collins", first: "Sara", side: "Client", title: "Head of production", company: "northwind", src: photo("sara-northwind") },
  james: { name: "James Hart", first: "James", side: "Client", title: "Producer", company: "lumen", src: photo("james-lumen") },
  zara: { name: "Zara Malik", first: "Zara", side: "Client", title: "Brand manager", company: "karachi-threads", src: photo("zara-karachi-threads") },
  daniel: { name: "Daniel Brooks", first: "Daniel", side: "Client", title: "Head of content", company: "brightside", src: photo("daniel") },
  elena: { name: "Elena Ruiz", first: "Elena", side: "Client", title: "Social media lead", company: "northwind", src: photo("elena-northwind") },
  omar: { name: "Omar Haddad", first: "Omar", side: "Client", title: "Digital lead", company: "falcon-ridge", src: photo("omar") },
  lena: { name: "Lena Vogel", first: "Lena", side: "Client", title: "Engineering manager", company: "nordlicht", src: photo("lena") },
  fatima: { name: "Fatima Noor", first: "Fatima", side: "Client", title: "Operations", company: "chai", src: photo("fatima") },
  hamza: { name: "Hamza Raza", first: "Hamza", side: "Freelancer", title: "Studio lead", company: "editside", src: photo("hamza-editside") },
  mei: { name: "Mei Lin", first: "Mei", side: "Freelancer", title: "Colourist", company: "editside", src: photo("mei") },
  noah: { name: "Noah Clarke", first: "Noah", side: "Freelancer", title: "Editor", company: "editside", src: photo("noah") },
  priya: { name: "Priya Shah", first: "Priya", side: "Freelancer", title: "Motion designer", src: photo("priya") },
  ayesha: { name: "Ayesha Khan", first: "Ayesha", side: "Freelancer", title: "UI/UX designer", src: photo("ayesha-khan") },
  bilal: { name: "Bilal Ahmed", first: "Bilal", side: "Freelancer", title: "Developer", src: photo("bilal-ahmed") },
  tom: { name: "Tom Walsh", first: "Tom", side: "Freelancer", title: "Developer", src: photo("tom") },
} satisfies Record<string, Person>;

export type PersonKey = keyof typeof people;

/** EditSide Studio, the micro-agency: its lead first, then two teammates. */
export const editsideTeam: PersonKey[] = ["hamza", "mei", "noah"];

/**
 * A round face photo. Size it with `size` (px) or a `size-*` class. `ring` draws a ring in the
 * card colour (for overlaps and for photos sitting on a plate); `lift` adds the tile shadow.
 * Decorative unless `label` is given, since the name is usually printed next to it.
 */
export function Face({
  who,
  size,
  ring = false,
  lift = false,
  label,
  className,
  style,
}: {
  who: PersonKey;
  size?: number;
  ring?: boolean;
  lift?: boolean;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const person = people[who];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      className={cn(
        "inline-block shrink-0 rounded-full bg-hp-field object-cover select-none",
        ring && "ring-2 ring-hp-raised",
        lift && "shadow-hp-raised",
        className,
      )}
      decoding="async"
      draggable={false}
      height={size ?? 64}
      loading="lazy"
      src={person.src}
      style={size ? { width: size, height: size, ...style } : style}
      title={label}
      width={size ?? 64}
    />
  );
}

/** Three overlapping faces (the agency). `size` is each face in px. */
export function TeamStack({
  team = editsideTeam,
  size = 24,
  className,
  lift = false,
}: {
  team?: PersonKey[];
  size?: number;
  className?: string;
  lift?: boolean;
}) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 items-center", className)}>
      {team.map((who, i) => (
        <Face
          className="relative"
          key={who}
          lift={lift}
          ring
          size={size}
          style={{ marginInlineStart: i ? -Math.round(size * 0.34) : 0, zIndex: team.length - i }}
          who={who}
        />
      ))}
    </span>
  );
}

type Company = { name: string; color: string; glyph: React.ReactNode };

const stroke = { fill: "none", stroke: "#fff", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2.2 } as const;

/** Original marks for the demo companies: a coloured tile with a simple white glyph. */
export const companies: Record<CompanyKey, Company> = {
  northwind: {
    name: "Northwind Media",
    color: "#1f4fd1",
    // An "N" with a wind stroke through it.
    glyph: (
      <>
        <path d="M7.5 17V7l9 10V7" {...stroke} />
        <path d="M4.5 12.5h3M16.5 11.5h3" {...stroke} strokeWidth={1.6} />
      </>
    ),
  },
  lumen: {
    name: "Lumen Studios",
    color: "#b45309",
    // A small sun.
    glyph: (
      <>
        <circle cx="12" cy="12" fill="#fff" r="3.4" />
        <path d="M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2M6.7 6.7l1.4 1.4M15.9 15.9l1.4 1.4M6.7 17.3l1.4-1.4M15.9 8.1l1.4-1.4" {...stroke} strokeWidth={1.8} />
      </>
    ),
  },
  "karachi-threads": {
    name: "Karachi Threads",
    color: "#0f766e",
    // Two running stitches.
    glyph: (
      <>
        <path d="M5 9.5c2.3-2.4 4.7 2.4 7 0s4.7 2.4 7 0" {...stroke} />
        <path d="M5 14.5c2.3-2.4 4.7 2.4 7 0s4.7 2.4 7 0" {...stroke} />
      </>
    ),
  },
  editside: {
    name: "EditSide Studio",
    color: "#5b21b6",
    // Clips on a timeline.
    glyph: (
      <>
        <rect fill="#fff" height="3" rx="1.5" width="9" x="5" y="6.5" />
        <rect fill="#fff" height="3" rx="1.5" width="10" x="9" y="10.5" />
        <rect fill="#fff" height="3" rx="1.5" width="6" x="5" y="14.5" />
      </>
    ),
  },
  brightside: {
    name: "Brightside Media",
    color: "#c2410c",
    // Half a sun on the horizon.
    glyph: <path d="M4.5 16h15M7.5 16a4.5 4.5 0 0 1 9 0M12 7.5v1.5M7 9.5l1 1M17 9.5l-1 1" {...stroke} />,
  },
  "falcon-ridge": {
    name: "Falcon Ridge Properties",
    color: "#334155",
    // A ridge line.
    glyph: <path d="M4.5 17 9.5 9.5l3 4 2.5-3 4.5 6.5Z" {...stroke} />,
  },
  nordlicht: {
    name: "Nordlicht Software",
    color: "#047857",
    // A four-point star.
    glyph: <path d="M12 4.5c.6 4.3 3.2 6.9 7.5 7.5-4.3.6-6.9 3.2-7.5 7.5-.6-4.3-3.2-6.9-7.5-7.5 4.3-.6 6.9-3.2 7.5-7.5Z" fill="#fff" />,
  },
  chai: {
    name: "Chai Collective",
    color: "#9a3412",
    // A cup.
    glyph: <path d="M6 9.5h9v4a4 4 0 0 1-4 4h-1a4 4 0 0 1-4-4v-4ZM15 10.5h1.2a2 2 0 0 1 0 4H15M9 5.5v1.5M12 5.5v1.5" {...stroke} strokeWidth={1.9} />,
  },
};

/**
 * A client company's mark: a rounded tile in the company colour with its glyph. `size` is px;
 * the corner radius scales with it.
 */
export function CompanyMark({
  company,
  size = 32,
  label,
  className,
  style,
}: {
  company: CompanyKey;
  size?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const mark = companies[company];
  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("inline-block shrink-0", className)}
      height={size}
      role={label ? "img" : undefined}
      style={style}
      viewBox="0 0 24 24"
      width={size}
    >
      <rect fill={mark.color} height="24" rx="6.5" width="24" />
      {mark.glyph}
    </svg>
  );
}

/** A company mark with its contact's face tucked into the bottom-right corner. */
export function MarkWithFace({
  company,
  who,
  size = 32,
  className,
}: {
  company: CompanyKey;
  who: PersonKey;
  size?: number;
  className?: string;
}) {
  const face = Math.round(size * 0.58);
  return (
    <span aria-hidden="true" className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      <CompanyMark company={company} size={size} />
      <Face
        className="absolute"
        ring
        size={face}
        style={{ right: -Math.round(face * 0.3), bottom: -Math.round(face * 0.3) }}
        who={who}
      />
    </span>
  );
}
