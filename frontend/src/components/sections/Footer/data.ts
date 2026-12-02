// Footer content for MilePay. Layout and column structure follow cal.com's footer.
import type { ComponentType, SVGProps } from "react";
import { Gauge, LockKeyhole, ReceiptText, Route, ScrollText, Stamp } from "./icons";

export const TAGLINE =
  "The client locks the money. The freelancer does the work. The client approves, and the freelancer gets paid.";
export const MISSION = "Milestone escrow and a tax ledger for Pakistan's freelancers and small agencies.";
export const COPYRIGHT = "© 2026 MilePay · IntraTech 3.0 prototype.";
export const DISCLAIMER = "“Funded” means recorded in the escrow ledger. No real money moves in this prototype.";

/** Links into this page and the app (sign-in with ?next= opens a screen after picking a demo account). */
export const LINKS = {
  tryClient: "/signin",
  tryFreelancer: "/signin",
  signIn: "/signin",
  getStarted: "/signup",
  hiring: "/signup?role=client",
  freelancer: "/signup?role=freelancer",
  escrow: "/#escrow",
  milestone: "/signin?next=/milestones/m2",
  ledger: "/signin?next=/ledger",
  architecture: "/architecture",
  pricing: "/#agencies",
  faq: "/#faq",
  tax: "/#tax",
  how: "/#how-it-works",
  demo: "/signin",
};

export type Icon = ComponentType<SVGProps<SVGSVGElement>>;
export type FooterLink = { label: string; href: string; icon?: Icon };
export type LinkGroup = { title: string; links: FooterLink[] };

/** Five link columns; each column stacks one or two groups. */
export const LINK_COLUMNS: LinkGroup[][] = [
  [
    {
      title: "Product",
      links: [
        { label: "How it works", href: LINKS.how, icon: Route },
        { label: "Escrow lock", href: LINKS.escrow, icon: LockKeyhole },
        { label: "Watermarked previews", href: LINKS.milestone, icon: Stamp },
        { label: "Revision meter", href: LINKS.milestone, icon: Gauge },
        { label: "Tax ledger", href: LINKS.ledger, icon: ReceiptText },
        { label: "Activity log", href: LINKS.ledger, icon: ScrollText },
      ],
    },
  ],
  [
    {
      title: "Who it's for",
      links: [
        { label: "Freelancers", href: LINKS.freelancer },
        { label: "Small agencies", href: LINKS.pricing },
        { label: "Clients abroad", href: LINKS.hiring },
        { label: "Local clients", href: LINKS.hiring },
      ],
    },
    {
      title: "Plans",
      links: [
        { label: "Free", href: LINKS.pricing },
        { label: "Pro", href: LINKS.pricing },
        { label: "Agency", href: LINKS.pricing },
      ],
    },
  ],
  [
    {
      title: "Security",
      links: [
        { label: "Every step checked", href: LINKS.architecture },
        { label: "A log nobody can edit", href: LINKS.ledger },
        { label: "Access control", href: LINKS.architecture },
        { label: "Architecture", href: LINKS.architecture },
      ],
    },
  ],
  [
    {
      title: "Try it",
      links: [
        { label: "Try as Client", href: LINKS.tryClient },
        { label: "Try as Freelancer", href: LINKS.tryFreelancer },
        { label: "Sign in", href: LINKS.signIn },
        { label: "Get started", href: LINKS.getStarted },
      ],
    },
  ],
  [
    {
      title: "Help",
      links: [
        { label: "FAQ", href: LINKS.faq },
        { label: "How tax is worked out", href: LINKS.tax },
        { label: "Demo accounts", href: LINKS.demo },
      ],
    },
  ],
];
