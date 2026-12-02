// Every app URL in one place. Use these instead of hand-written strings.
import type { Role } from "./types";

export const routes = {
  home: "/",
  signIn: (next?: string) => (next ? `/signin?next=${encodeURIComponent(next)}` : "/signin"),
  signUp: (role?: Role) => (role ? `/signup?role=${role}` : "/signup"),
  onboarding: (role: Role) => `/onboarding/${role}`,
  dashboard: "/dashboard",
  clients: "/clients",
  client: (id: string) => `/clients/${id}`,
  freelancers: "/freelancers",
  freelancer: (id: string) => `/freelancers/${id}`,
  /** The counterparty's profile page, seen from `viewer`'s side. */
  counterparty: (viewer: Role, id: string) => (viewer === "freelancer" ? `/clients/${id}` : `/freelancers/${id}`),
  milestone: (id: string) => `/milestones/${id}`,
  inbox: "/inbox",
  ledger: "/ledger",
  payments: "/payments",
  /** Stack & API flow (public: readable signed in or out). */
  architecture: "/architecture",
  /**
   * The invite link for a pending contract. `inviteeRole` is the side being invited: "client"
   * when a freelancer started the contract, "freelancer" when a client did.
   */
  invite: (contractId: string, inviteeRole: Role, email?: string) =>
    `/signup?role=${inviteeRole}&invite=${encodeURIComponent(contractId)}${email ? `&email=${encodeURIComponent(email)}` : ""}`,
} as const;

/** Routes that work signed out (no redirect to /signin). /architecture is the judges' "Stack & API flow" page. */
export const PUBLIC_PATHS = ["/signin", "/signup", "/architecture"];

/** Routes that use the minimal shell (logo + steps, no view tabs). */
export const isEntryPath = (path: string) => PUBLIC_PATHS.includes(path) || path.startsWith("/onboarding");

export interface ViewTab {
  label: string;
  href: string;
  /** Extra path prefixes that keep this tab underlined (e.g. /clients/c42). */
  match: string[];
}

/** Role-aware view tabs for the top bar (the brief's "Views"). */
export const VIEW_TABS: Record<Role, ViewTab[]> = {
  freelancer: [
    { label: "Overview", href: "/dashboard", match: ["/dashboard"] },
    { label: "Clients", href: "/clients", match: ["/clients"] },
    { label: "Milestones", href: "/dashboard#milestones", match: ["/milestones/"] },
    { label: "Inbox", href: "/inbox", match: ["/inbox"] },
    { label: "Ledger", href: "/ledger", match: ["/ledger"] },
  ],
  client: [
    { label: "Overview", href: "/dashboard", match: ["/dashboard"] },
    { label: "Freelancers", href: "/freelancers", match: ["/freelancers"] },
    { label: "Milestones", href: "/dashboard#milestones", match: ["/milestones/"] },
    { label: "Inbox", href: "/inbox", match: ["/inbox"] },
    { label: "Payments", href: "/payments", match: ["/payments"] },
  ],
};
