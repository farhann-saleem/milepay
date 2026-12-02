// Pages the Ask palette can search. cal.com loads these from /api/links; this build derives
// them from the nav menus instead (same shape: title, href, group, keywords), plus where each
// one opens: a section of this page, or the app (sign-in, sign-up, /architecture).
import {
  demoAccounts,
  escrowLock,
  howItWorks,
  industries,
  plainLinks,
  productItems,
  resourceItems,
  securityItems,
  type NavItem,
} from "../Nav/data";

export type SiteLink = { title: string; href: string; group: string; keywords?: string };

const fromItems = (group: string, items: Pick<NavItem, "title" | "href" | "description">[]): SiteLink[] =>
  items.map((item) => ({ title: item.title, href: item.href, group, keywords: item.description }));

const ALL_LINKS: SiteLink[] = [
  ...fromItems("Product", [howItWorks, escrowLock, ...productItems]),
  ...plainLinks.map((link) => ({ title: link.label, href: link.href, group: "Product" })),
  ...fromItems("Who it's for", industries.flatMap((industry) => [industry, ...industry.audiences])),
  ...fromItems("Security", securityItems),
  ...fromItems("Resources", resourceItems),
  ...demoAccounts.map((account) => ({
    title: `Try it as ${account.role}`,
    href: account.href,
    group: "Demo",
    keywords: `${account.name} ${account.hint}`,
  })),
];

/** Every page once (the first title wins). */
export const SITE_LINKS = ALL_LINKS.filter(
  (link, i) => ALL_LINKS.findIndex((other) => other.title.toLowerCase() === link.title.toLowerCase()) === i,
);

/** Does the link leave this page for the app (sign-in, sign-up) or a prototype demo account? */
export const opensDemo = (href: string) => href.includes("?as=") || /^\/(signin|signup|dashboard)\b/.test(href);

/** Short "where it opens" label shown beside a page. */
export function whereLabel(href: string) {
  if (href.startsWith("/#")) return "This page";
  if (href.includes("?as=nm")) return "Demo · Client";
  if (href.includes("?as=es")) return "Demo · Freelancer";
  if (href.startsWith("/signin?next=")) return "Demo account";
  if (href.startsWith("/signin")) return "Sign in · demo accounts";
  if (href.startsWith("/architecture")) return "App";
  if (href.startsWith("/signup")) return "Create an account";
  if (href.startsWith("/dashboard")) return "App";
  return href;
}
