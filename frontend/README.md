# MilePay website

MilePay's homepage, built on the cal.com homepage design: same layout, components, spacing and
animations, with MilePay's content, screens, photos and brand. The clickable product prototype
runs inside the same site at `/demo/`.

*Where every milestone gets paid on time.* Milestone escrow and a tax-compliance ledger for
Pakistan's freelancers and micro-agencies (IntraTech 3.0 prototype, demo data).

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3200. The app is at `/signin`, `/signup` and `/dashboard`; homepage sign-in,
sign-up and "Try as Client / Freelancer" links go there. The old clickable prototype is still at
http://localhost:3200/demo/index.html (used for /architecture, the ledger and pricing links).

## Page sections

Each section lives in `src/components/sections/<Folder>/`. `index.tsx` holds the section and
`data.ts` holds its editable text and numbers.

| Anchor | Folder | What it shows |
|---|---|---|
| `#top` | `Hero` | "Where [photo] all work [milestone chip] / gets paid [lock PKR] every time." Same pattern as cal.com's "Where [photo] people [slot] / find [clock] the time to meet": the lock (`LockWidget.tsx`) opens when the chip reaches Released. Lines at 1440: 817px / 870px (cal.com 795 / 860). On phones "all" drops, three lines like cal.com |
| `#how-it-works` | `ProductTour` | macOS desktop: milestone page → transaction log → freelancer dashboard → tax ledger |
| `#escrow` | `OneLink` | "Getting paid took a month of reminders. Now it's one lock." |
| `#both-sides` | `CalAi` | Tabs: Client, Freelancer, Tax ledger, Activity log |
| `#features` | `Product` | "How MilePay keeps both sides safe": six simple rules shown with the client and freelancer photos |
| `#community` | `Apps` | Where clients and freelancers come from (roadmap) |
| `#security` | `Agents` | "Try to cheat. The server says no." 403 / 409 / 404 / 403 |
| `#examples` | `Customers` | The three demo scenarios, labelled Example |
| `#tax` | `Events` | Same invoice, export vs domestic tax |
| `#architecture` | `Discover` | One request traced, live feed, two security layers |
| `#agencies` | `Enterprise` | Agency plan and security points, with cal.com's three tilted photo prints |
| `#faq` | `Faq` | 8 questions plus a local "ask" box |
| `#get-started` | `GetStarted` | "Lock your next milestone." |

Nav, the Ask MilePay corner (⌘K) and the footer are in the same folder.

## The app (demo, runs in the browser)

Sign in at `/signin` with a demo account, or create one at `/signup`. All data is demo data kept in
`localStorage` (`src/lib/milepay/`: engine with the 5 states, tax, hash chain and the seed). "Funded"
means recorded in the escrow ledger; no real money moves.

| Route | Who | What it shows |
|---|---|---|
| `/signup`, `/signin` | everyone | Choose Client or Freelancer; demo accounts by role |
| `/onboarding/freelancer` | freelancer | 4 steps: what you do, tax, first client and milestone, invite link |
| `/onboarding/client` | client | 3 steps: company, your invitation, lock the first milestone |
| `/dashboard` | both | LoopAI-style: KPI cards, chart, clients or milestones table, priority tasks, Ask MilePay |
| `/clients`, `/clients/[id]` | freelancer | Every client with money released and in escrow, and a profile per client |
| `/freelancers`, `/freelancers/[id]` | client | Everyone you hired, with a profile per freelancer |
| `/milestones/[id]` | both | Steps, protected preview per work type, actions, revisions, tax, history log |
| `/inbox` | both | Updates grouped by day |
| `/ledger` | freelancer | Tax totals and chain check |
| `/payments` | client | Review queue, funding, every payment with a receipt |
| `/architecture` | everyone | One request traced through the server checks, live feed, attacks |

Demo freelancers cover every work type: EditSide Studio (video agency), Ayesha Khan (designer),
Bilal Ahmed (developer), Hira Siddiqui (writer), Faisal Qureshi (marketer), Maryam Ali
(photographer). Changing `DB_VERSION` in `src/lib/milepay/constants.ts` reseeds every browser.

## Design rules

- **Cal.com design system:** tokens in `src/styles/theme.css`, light/dark colours in
  `src/styles/custom.css`. Breakpoints are `max-tablet:` (810px) and `max-desktop:` (1200px).
- **No pills:** section labels use `SectionBadge` (cal.com's small bordered box, rounded-md) or `Overline` (plain uppercase text, no line
  in front), and status is plain text with an icon.
- **No dashes:** no em dash, en dash, spaced hyphen or hyphenated word in visible text.
- **Short intros:** every section intro is at most 3 lines at 1440px, like cal.com.
- **Contrast:** every visible text passes WCAG AA, checked with a script over the whole page.
- **Alignment:** every section uses the same `page-measure` width, so headings share one left
  edge at every width. Checked at 390, 810, 1024 and 1728px with no horizontal overflow.
- **Honest content:** no testimonials, customer logos or usage stats. Demo scenarios are
  labelled as examples, and "Funded" means recorded in the escrow ledger.
- **No cal.com brand assets:** the wordmark, icon and photos are MilePay's. The wordmark is
  generated from Cal Sans by `tools/make-logo.py`.

## Other files

- `public/milepay/`: logo, icon, photos, platform logos.
- `public/demo/`: the clickable prototype (vanilla HTML/JS). It is a copy of
  `../milepay`; update it there and copy it again.
- `docs/milepay-brief.md`: the content map used to adapt each cal.com section.
- `/preview/<Folder>` (dev only): renders one section on its own.
