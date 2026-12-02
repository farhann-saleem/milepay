# Brief: MilePay app (onboarding + dashboards) inside milepay-web

Build MilePay's logged-in product as real Next.js pages in
`/Users/muhammadusman/Desktop/Hackathon/milepay-web`, in the **same cal.com design system as the
homepage** (MilePay theme: `src/styles/*` tokens `hp-*`, Cal Sans, cal.com cards, buttons, motion).
Read `README.md`, `docs/milepay-brief.md` and
`/Users/muhammadusman/Desktop/Hackathon/milepay-original/MILEPAY_CONTEXT.md` first.

## Who uses it (the user's words, made simple)

A layman must instantly understand the relationship:

- **Client** hires someone, **locks money first**, reviews the work, approves, and the money is released.
- **Freelancer** does the work and gets paid. This can be one person or a micro-agency with a team.
  The freelancer manages **all their clients** in one place.

The work is **not only video**. A freelancer can be a developer, designer, writer/translator, video
editor, marketer or photographer. What gets delivered differs per profession, while the rule
stays the same: **the client sees a protected preview until release; the original unlocks on
release.**

| Work type | What's submitted | Preview before release | Unlocks on release |
|---|---|---|---|
| Developer | repo/branch + staging URL + release notes | staging link with a "MilePay · unpaid" banner, read-only repo view | repo transfer / production handover |
| Designer | Figma file + exports | watermarked low-res exports | source file + full-res exports |
| Writer / translator | document | first part readable, rest blurred, watermark | full .docx / .pdf |
| Video editor | video file | watermarked preview player | clean master file |
| Marketer | campaign report + creatives | watermarked creatives, summary only | full report + source creatives |
| Photographer | gallery | low-res watermarked gallery | full-res gallery |

The same 5 states always apply: **Draft → Funded → Submitted → Approved → Released** (release is
automatic on approval). Other rules: revisions are counted per milestone, a revision asking for new
work becomes a paid **change request**, either side can raise a **dispute** (freezes money), the
server calculates **tax** (export 0.25% PSEB final tax if the client is abroad and the freelancer
is PSEB-registered; domestic = example rates set by admin), and there is an **insert-only,
hash-chained activity log**. No real money moves: "Funded" means recorded in the escrow ledger.

## Design reference for the dashboards: LoopAI

`/Users/muhammadusman/Desktop/Hackathon/loopai` (served at http://localhost:5180; screenshot
`preview-overview.png`, code `app.js` + `styles.css`) is a freelancer CRM dashboard.

**Copy its structure and density:**
- top bar: logo, connected platforms, view tabs, settings/notifications/avatar
- KPI cards with a comparison to last month
- a dot-matrix earnings chart with a period picker
- a "manage" table with filter tabs
- a "priority tasks" list
- an assistant panel with suggested actions and an ask box

**Restyle it in MilePay's theme:** cal.com dark/light tokens, Cal Sans, cal.com radii and
shadows, the chart in ink/muted/accent instead of purple/mint. No pastel gradients.

**MilePay rule: no pills.** LoopAI's tabs, badges and status chips become:
- underlined tabs or cal.com's segmented tab control
- plain text with an icon for status (Draft, Funded, Submitted, Approved, Released, Disputed)
- plain-text deltas like "+4 vs last month"

## Routes

All under `src/app/(app)/`, with their own layout: an app shell without the marketing nav/footer.

- **`/signup`:** choose your side, with two clear cards: "I'm hiring (Client)" and "I'm a
  freelancer". Each lists what happens next in 3 lines. `?role=client|freelancer` preselects.
- **`/signin`:** an email field, plus demo accounts grouped by role (clearly "demo").
- **`/onboarding/freelancer`:** a stepper with Back/Continue, progress and a step count. Each
  step has a live side panel showing what it unlocks:
  1. **You:** name, solo or agency (team size), work type, city.
  2. **Where clients find you:** pick platforms (Upwork, Fiverr, LinkedIn, Instagram, WhatsApp,
     Behance, GitHub…). Importing them is "on the roadmap".
  3. **Tax setup:** PSEB registered? (yes/no and reg no.); explain export 0.25% vs domestic with
     a live example on PKR 150,000.
  4. **How you get paid:** a payout method choice (bank transfer, Payoneer, JazzCash). Do **not**
     ask for account numbers: "add details later, nothing is charged in this demo".
  5. **First contract:** client name, email, country (decides export/domestic automatically),
     milestones (title, amount, due date), revisions included, and a live tax preview per
     milestone.
  6. **Invite your client:** a copyable invite link and a "what happens next" timeline (client
     accepts → funds → you start). Ends at the dashboard with the new contract in "Waiting for
     client".
- **`/onboarding/client`:**
  1. **Your company:** name, country, what you hire for.
  2. **How MilePay protects you:** fund → work → review → approve → release, and what you
     can/can't do (you can't be charged before approving; the freelancer can't take money early).
  3. **Your invitation:** a pending contract from a freelancer with milestones, revisions,
     deliverable type and the tax note. Accept, or ask for changes.
  4. **Fund the first milestone:** the amount locked in escrow, with a clear "recorded, no real
     payment in this demo".
  5. **Done:** go to the dashboard, with "Next: the freelancer starts work".
- **`/dashboard`:** role-aware.
  - **Freelancer**, LoopAI layout:
    - Views: Overview · Clients · Milestones · Inbox · Ledger.
    - KPIs: Clients, In escrow, Released this month, Tax this month (each vs last month).
    - Earnings chart: released vs in escrow, by day/month.
    - "Manage milestones" table with tabs Needs you / Active / Completed / Disputed, columns
      client, milestone, work type, due, amount, status.
    - Priority tasks: submit work, quote a change request, chase funding, reply to a dispute.
    - Ask MilePay panel: answers locally from `src/components/sections/AskCorner/faq.ts`.
  - **Client:**
    - Views: Overview · Freelancers · Milestones · Inbox · Payments.
    - KPIs: In escrow, Waiting for your review, Paid this month, Freelancers.
    - Spend chart, a review queue (approve / request revision / dispute) and a freelancers list.
- **`/clients` and `/clients/[id]`** (freelancer): every client with country, export/domestic,
  contracts, total released, in escrow, last activity, plus a client profile page with a timeline.
- **`/freelancers` and `/freelancers/[id]`** (client): the mirror image.
- **`/milestones/[id]`:**
  - a stepper with times
  - the deliverable preview **for its work type** (table above)
  - role-specific actions (freelancer: submit; client: approve / request revision / dispute)
  - the revision meter, with the scope check producing a change request
  - the tax breakdown (server-calculated)
  - the hash-chained log with "Chain intact"
- **`/inbox`:** notifications and activity. **`/ledger`** (freelancer) and **`/payments`**
  (client).

## Engine

Port the prototype's simulated backend `/Users/muhammadusman/Desktop/Hackathon/milepay/server.js`
(sessions, role guard, row-level visibility, 5-state machine, tax function, SHA-256 hash chain,
request log, localStorage) to TypeScript in `src/lib/milepay/`. Keep the same rules and errors
(403/404/409).

- Rename the roles to `client` / `freelancer`.
- Expose a React store: `useSyncExternalStore`, synced across tabs through the `storage` event.
- Include a "Reset demo data" action.

**Seed data:**
- Every freelancer has several clients, with milestones in every state and 6 months of releases,
  so the charts are real demo data.
- Freelancers (demo):
  - **EditSide Studio**: video agency, Lahore, team of 4, PSEB registered. Keep the homepage's
    numbers for contract #0042 with Northwind Media.
  - **Ayesha Khan**: UI/UX designer, Karachi, solo, PSEB registered.
  - **Bilal Ahmed**: full-stack developer, Islamabad, solo, not PSEB registered, so his export
    work shows the domestic/other treatment honestly.
- Clients (demo): Northwind Media (USA), Lumen Studios (UK), Karachi Threads (Pakistan), plus a
  few more across UAE, Germany, Canada and Pakistan.
- Avatars: photo avatars like LoopAI's, from `public/milepay/avatars/<name>.webp` (AI-generated, modern casual clothes), falling back to initials.

## Quality bar ("AAA")

- **Pixel discipline:** one grid, consistent spacing (4/8 scale), aligned edges, equal card
  heights in a row, numbers in `tabular-nums`, no overflow at 1440, 1280, 1024, 810 and 390px.
- **Text:** every text passes WCAG AA in light **and** dark.
- **Motion:** cal.com-like motion (`ease-hp`, 150–600ms). Respect `prefers-reduced-motion`.
- **States:** empty, loading and error states exist. Forms validate inline. Keyboard and focus
  rings work.
- **Honesty:** clearly demo data; no real payments; no fake testimonials.
- **Links:** homepage CTAs will point here: "I'm hiring" → `/signup?role=client`, "I'm a
  freelancer" → `/signup?role=freelancer`, "Sign in" → `/signin`.
- `npx tsc --noEmit -p .` has no errors. Don't `npm install` new packages (react, next, motion,
  @base-ui/react, clsx and tailwind-merge are available). Don't commit. The dev server runs at
  http://localhost:3200 (don't restart it).
