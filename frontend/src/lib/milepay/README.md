# MilePay app engine (`src/lib/milepay`)

The logged-in product runs entirely in the browser on demo data. This folder is a TypeScript
port of the prototype's simulated backend (`../milepay/server.js`) plus a React store, pure
selectors and helpers. Pages never touch `localStorage` themselves: they read through hooks and
change things through `api()` / `actions`, which enforce the same rules as the real backend would.

```
types.ts       data model (User, Contract, Milestone, LedgerEntry, …)
constants.ts   rules and tables: STATES, RULES, TAX_RATES, WORK_TYPES, COUNTRIES, PLATFORMS, ONBOARDING_STEPS…
crypto.ts      sync SHA-256 + the ledger hash
tax.ts         taxFor(type, gross), incomeType(country, pseb)
engine.ts      runApi() (role guard, visibility, state machine, tax, hash chain, request log), verifyChain()
seed.ts        createSeed(now), DEMO_ACCOUNTS
store.ts       browser store: api(), actions, session, onboarding draft, resetDemo()
selectors.ts   pure view data: kpis, earningsSeries, milestoneRows, counterparties, priorityTasks, inbox…
hooks.ts       "use client" hooks over the store (useMilePay, useSession, useKpis…)
format.ts      formatPKR, formatDate, formatRelative, formatDue, initials…
routes.ts      every URL, VIEW_TABS per role, PUBLIC_PATHS (/signin, /signup, /architecture)
index.ts       one import for all of the above: `import { useKpis, actions } from "@/lib/milepay"`
```

## Data model

| Thing | Key fields | Notes |
|---|---|---|
| `User` | `id, name, email, role: "client" \| "freelancer", country, city, onboarded, avatar, contact` | Freelancer: `workType, teamSize, team, pseb, platforms, payout`. Client: `hiresFor, contact` (the person you deal with; their photo is the company's `avatar`). |
| `Contract` | `no, client, freelancer, country, type, workType, revisions, status, createdBy` | `status`: `pending` (the side that did NOT create it must accept) → `active` / `declined`. `type` (income type) comes from the client's country + the freelancer's PSEB number. |
| `Milestone` | `contract, n, title, amount, state, rev, version, due, disputed, deliverable` | `state` ∈ Draft → Funded → Submitted → Approved → Released. `disputed` is a flag that freezes it (not a 6th state). `deliverable` follows `WORK_TYPES` (developer, designer, writer, video, marketer, photographer). |
| `ChangeRequest` | `milestone, note, status, reason, amount, newMilestone, declinedAt` | Created when a revision note asks for new work or no revisions are left (202). Quoting it drafts a new milestone; the client accepts by funding it or declines (`status: "declined"`, draft removed). |
| `TaxRecord` | `milestone, type, gross, lines, tax, net, entry` | Written by the engine at release. |
| `LedgerEntry` | `id, milestone, event, actor, amount, data, at, prev, hash` | Insert-only, SHA-256 chained (`verifyChain`). |
| `RequestLogEntry` | `actor, method, path, status, code, stop, ms, note` | Live request feed; `stop` indexes `NODES`. |

Money is whole PKR. Dates are ISO strings; `due` is `YYYY-MM-DD`.

**Tax.** `export` = client abroad + PSEB-registered freelancer → 0.25% final tax. `domestic` =
client in Pakistan → sales tax 10% + withholding 6% (example rates, "set by admin").
`export_unregistered` = client abroad, freelancer without PSEB → 1% (example). Bilal Ahmed has no
PSEB number, so his foreign work shows that honestly. (Change in behaviour vs the prototype:
the prototype refused export contracts without PSEB with a 422; here they are allowed and taxed
as `export_unregistered`.)

## Demo data

`createSeed(now)` writes a 2026 timeline shifted so it always ends "a few hours ago", so the
charts are current whenever the demo is seeded (`seededAt`). Reset puts it back.

- **Freelancers:** EditSide Studio (video agency, Lahore, team of 4, PSEB), Ayesha Khan (UI/UX
  designer, Karachi, solo, PSEB), Bilal Ahmed (full-stack developer, Islamabad, solo, no PSEB).
- **Clients:** Northwind Media (US), Lumen Studios (UK), Karachi Threads (PK), Brightside Media
  (CA), Falcon Ridge Properties (UAE), Nordlicht Software (DE), Chai Collective (PK).
- Contract **#0042** (EditSide × Northwind) keeps the homepage's numbers: M "Rough cut + script
  lock" 100,000 released, "Final cut, colour, captions" 150,000 submitted (2 of 2 revisions used),
  "Shorts pack" 50,000 funded. EditSide's last 30 days: released 380,000, tax 950; in escrow 450,000.
- Every freelancer has 4 clients, milestones in every state and 6 months of releases. There are
  2 change requests (one waiting for EditSide's quote, one quoted and waiting for Lumen to fund),
  revisions, 2 disputes (Ayesha ↔ Falcon Ridge, Brightside ↔ Bilal), and pending invitations
  (Brightside → EditSide, Bilal → Falcon Ridge).
- Photos: `/milepay/avatars/*.webp` on `user.avatar` and `user.contact.avatar`. `<Avatar>` falls
  back to initials while a photo loads or if it is missing.

Sign in on `/signin` with any demo account (no passwords), or with `DEMO_ACCOUNTS[i].email`.

## The API

```ts
import { api, actions } from "@/lib/milepay";

const r = api("POST", "/milestones/m2/approve");   // as the signed-in user
// r = { ok, status, code, note, data }
if (!r.ok) showError(r.note);                       // e.g. 403 "Only the client can approve"
```

| Method | Path | Who | Errors |
|---|---|---|---|
| POST | `/contracts` | client or freelancer | 422 invalid input |
| GET | `/contracts/:id` | its parties | 404 |
| POST | `/contracts/:id/accept` · `decline` · `request-changes` | the invited side | 403 own contract, 404, 409 not pending |
| GET | `/milestones/:id` | its parties | 404 (row-level visibility) |
| POST | `/milestones/:id/fund` | client | 403 role, 404, 409 wrong state / not accepted, 423 disputed |
| POST | `/milestones/:id/submit` | freelancer (`{ deliverable? }`) | same |
| POST | `/milestones/:id/approve` | client → releases automatically | same |
| POST | `/milestones/:id/revision` | client (`{ note }`) | 202 → paid change request on new scope / no revisions left |
| POST | `/milestones/:id/release` | system only | 403 for everyone else |
| POST | `/milestones/:id/dispute` | either party (`{ note }`) | 409 not in escrow / already disputed |
| POST | `/milestones/:id/resolve` | admin | 403 |
| POST | `/change-requests/:id/quote` | freelancer (`{ amount, title?, due? }`) | 403, 404, 409 already quoted |
| POST | `/change-requests/:id/decline` | client: turns a quote down (removes the unfunded draft; logs `change_request_declined`). Accepting = funding `cr.newMilestone` | 403, 404, 409 not quoted / already funded |
| GET | `/tax/:milestoneId` | its parties | 404 |
| GET | `/ledger/verify` | signed in | |
| POST | `/ledger/tamper` | always 403 `insert_only` | |

`actions` wraps the common ones: `fund(id)`, `submit(id, deliverable?)`, `approve(id)`,
`requestRevision(id, note)`, `dispute(id, note)`, `quoteChange(crId, amount, { title, due })`,
`declineChange(crId)`,
`createContract({...})`, `acceptContract(id)`, `declineContract(id)`,
`requestContractChanges(id, note)`, `tamperLedger()`, `verifyLedger()`, `corruptLedger()` (demo:
edits a row behind the trigger so "Chain intact" breaks).

## Session and onboarding

```ts
import { signIn, signInAs, signUp, signOut, resetDemo, currentUser,
         saveOnboardingDraft, completeOnboarding, updateProfile,
         createDemoInvitation, markInboxRead } from "@/lib/milepay";
```

- `signIn(email)` / `signInAs(userId)` → `{ ok, user } | { ok: false, note }`.
- `signUp({ name, email, role, country? })` creates the account (or claims an invited one) and
  signs in; the user has `onboarded: false`, so the shell sends them to `/onboarding/<role>`.
- Sessions are **per tab** (sessionStorage), seeded from the last sign-in, so two tabs can be
  the client and the freelancer side by side. The database is shared and syncs across tabs.
- Onboarding: call `saveOnboardingDraft({ step, data })` on every step (data is merged; the top
  bar's progress reads `step`), read it with `useOnboardingDraft()`, then
  `completeOnboarding(profileFields)` at the end. `ONBOARDING_STEPS[role]` has the step titles.
- A new client with no invitation invites their own freelancer (`actions.createContract`), or tries
  `createDemoInvitation(workType)`, which picks the demo freelancer and milestone titles for that work
  type and sends a pending contract through the engine. Either side can invite the other:
  `routes.invite(contractId, inviteeRole, email)`.

## Hooks (client components)

All hooks are SSR-safe: on the server and during hydration they see an empty snapshot
(`hydrated: false`, no user, empty lists), then the browser data.

| Hook | Returns |
|---|---|
| `useMilePay()` | the whole snapshot `{ hydrated, db, session, clock, lastResult }` |
| `useSession()` / `useCurrentUser()` | `{ hydrated, user, role }` / `User \| null` |
| `useNow()` | the snapshot time (ms): use it as "now" for relative dates |
| `useKpis(period?)` | `{ periodLabel, compareLabel, items: Kpi[] }`; freelancer: Clients, In escrow, Released, Tax; client: In escrow, Waiting for your review, Paid, Freelancers. `period`: `"rolling"` (30 days, default) or `"calendar"` (this month) |
| `useEarningsSeries("day" \| "month", count?)` | buckets `{ label, released, tax, net, funded, escrow }` (30 days / 6 months) |
| `useMilestoneRows({ tab, counterpartyId, contractId, state, search })` | rows with `counterparty, side, needsYou, nextStep, changeRequest, href`; tabs `needs_you \| active \| completed \| disputed \| all` |
| `useMilestoneTabCounts()` | counts per tab |
| `useCounterparties()` | freelancer → clients, client → freelancers, with `released, inEscrow, unfunded, contracts, lastActivity, href` |
| `useCounterparty(id)` | profile + `contractDetails` + `timeline`, or `null` (not yours = 404) |
| `usePriorityTasks()` | submit work, quote a change request, chase funding, reply to a dispute, review, fund, accept… |
| `useInbox(limit?)` | `{ items, unread }` (what the other side did, newest first) |
| `useMilestone(id)` | the milestone page: `stepTimes, revisions, changeRequests, tax, taxIsFinal, locked, timeline, chain, can, nextStep`, or `null` |
| `useTaxLedger()` | releases with tax, totals and `byType` |
| `useMoneyMovements()` | funded / released entries from the viewer's side |
| `useChain()` / `useRequestFeed(n)` | hash-chain status / latest requests |
| `useMilePaySelector(fn, deps)` | your own derived data, memoised per snapshot |

The selectors in `selectors.ts` are plain functions `(db, userId, now)` if you need them
outside React.

## UI primitives (`src/components/app`)

Built from the homepage's exact class strings (`styles.ts`), light and dark:
`Button` (dark / gray / ghost / danger; `href` renders a Link), `Card` (raised / plate / inset),
`Panel` (titled card), `KpiCard`, `Table/THead/TBody/TR/TH/TD`, `StatusText` (icon + text, no
pill), `Tabs` (underline), `TabLinks`, `SegmentedTabs` (cal.com control, for small pickers),
`Field/Input/Textarea/Select/Checkbox/RadioCards`, `Stepper` (horizontal / vertical / bar),
`EmptyState/ErrorState/Skeleton`, `Avatar/AvatarStack`, `Money/Delta`, `DotMatrixChart`,
`Dialog/DialogClose`, `PageHeader`, and `Todo` (scaffold note; delete when a page is built).
Icons are in `icons.tsx`.

## The shell

`src/app/(app)/layout.tsx` renders the top bar and an `AuthGate`:

- Signed out on a private page → `/signin?next=…`; unfinished onboarding → `/onboarding/<role>`;
  a page for the other role (`/clients`, `/ledger` vs `/freelancers`, `/payments`) → `/dashboard`.
- `/signin`, `/signup` and `/onboarding/*` get the minimal bar (logo + onboarding progress).
- The page is always rendered (Next's instant-navigation check needs the segment) but hidden
  behind a skeleton until the store is hydrated, so page views must cope with an empty snapshot
  (`user === null` → render nothing).

## Adding a page

1. Create `src/app/(app)/<route>/page.tsx` as a **server** component that exports `metadata`
   and renders a client view next to it:

   ```tsx
   // src/app/(app)/reports/page.tsx
   import type { Metadata } from "next";
   import { ReportsView } from "./ReportsView";
   export const metadata: Metadata = { title: "Reports" };
   export default function Page() { return <ReportsView />; }
   ```

2. Write the view as a client component using hooks + primitives:

   ```tsx
   "use client";
   import { PageHeader, Panel, KpiCard } from "@/components/app";
   import { useKpis, useSession } from "@/lib/milepay";
   export function ReportsView() {
     const { user } = useSession();
     const kpis = useKpis();
     if (!user) return null;
     return (<div className="grid gap-6"><PageHeader title="Reports" />…</div>);
   }
   ```

3. **Dynamic routes** (`[id]`): the id is only known at request time (`cacheComponents` is on),
   so pass the params promise into Suspense and unwrap it in the client view with `use()`:

   ```tsx
   export const instant = true;
   export default function Page({ params }: { params: Promise<{ id: string }> }) {
     return <Suspense fallback={<PageSkeleton />}><ThingView params={params} /></Suspense>;
   }
   // ThingView: const { id } = use(params);
   ```

   `useSearchParams()` also needs a Suspense boundary (see `/signup`).

4. Add it to `routes.ts` (and `VIEW_TABS` if it is a top-level view; `ROLE_ONLY` in
   `AuthGate.tsx` if only one side may see it).

Rules of thumb: never call `Date.now()`/`new Date()` during render (use `useNow()`), no pills
(status = `StatusText`, counts and deltas as plain text), money through `Money`, give grids whose
children truncate text `grid-cols-1` / `min-w-0` so long names can't widen the page at 390px,
and check light + dark.
