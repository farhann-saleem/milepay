# Brief: turn the cal.com homepage rebuild into MilePay's homepage

`/Users/muhammadusman/Desktop/Hackathon/milepay-web` is a Next.js 16 + React 19 + Tailwind v4
copy of the cal.com homepage. Every section's markup, styles and (mostly) animations already
match cal.com exactly. The job: **keep cal.com's layout, components, spacing and animations
exactly, and replace the content with MilePay's**, so it looks like cal.com built MilePay's site.

## MilePay in one paragraph (source: `/Users/muhammadusman/Desktop/Hackathon/milepay-original/MILEPAY_CONTEXT.md`, read it)

MilePay ("milestone + pay") is milestone escrow plus a tax-compliance ledger for Pakistan's
freelancers and micro-agencies (IntraTech 3.0 hackathon prototype). Tagline: *"Where every
milestone gets paid on time."* The **Client** locks money into escrow per milestone, the
**Contractor** delivers, the client approves, and the money is released automatically. States:
**Draft → Funded → Submitted → Approved → Released** (the landing shows 4 steps: Draft, Funded,
Submitted, Released, because release happens automatically on approval). The server enforces
every step: an illegal jump returns **403** and is logged. Tax is calculated on the server:
**export** (client abroad + PSEB-registered contractor) = **0.25% final tax**; **domestic**
(client in Pakistan) = sales tax + withholding at **example rates set by the admin**. Every event
goes into an **insert-only log with a SHA-256 hash chain** ("Chain intact"). Wow features:
watermark until release ("MILEPAY · UNPAID"), revision meter + scope check (a revision asking for
new work becomes a paid **change request**, e.g. PKR 35,000), live blocked-attempt demo, tamper
demo, tax split.

**Demo data (use these exact numbers):** contractor **EditSide Studio** (Lahore, PSEB reg
`PSEB-F-21837`); clients **Northwind Media** (USA, export), **Lumen Studios** (UK, export),
**Karachi Threads** (Pakistan, domestic). Contract #0042 (Northwind): M1 Rough cut + script lock
PKR 100,000 (Released Nov 28) · M2 Final cut, colour, captions PKR 150,000 (Submitted, 2 of 2
revisions used) · M3 Shorts pack PKR 50,000 (Funded). Contract #0039 (Lumen): Podcast edit ep.
12–14 PKR 250,000 (Funded). Contract #0045 (Karachi Threads): Brand film rough cut PKR 120,000
(Draft, domestic). November released PKR 380,000, tax PKR 950, net PKR 379,050. In escrow now PKR
450,000. Export example: PKR 150,000 → tax PKR 375 → keep PKR 149,625. Domestic example: ~PKR
24,000 tax → keep ~PKR 126,000. Pricing (prototype): Free / Pro PKR 2,900 per month (2,300 yearly)
/ Agency PKR 7,900 (6,300 yearly).

## Rules

1. **Exact cal.com design.** Keep the section's structure, Tailwind classes, sizes, spacing,
   reveal and demo animations, timings and interactions. Change words, numbers, images, icons and
   the *content* of demos (e.g. a booking calendar becomes a milestone card), not the design
   system. When a cal.com demo shows a product UI, show the equivalent **MilePay** UI in the same
   visual language (same card styles, same motion).
2. **No pills.** Replace every pill/badge/overline (`data-slot="badge"`, `data-overline`, the
   hero "NEW …" badge, small rounded tag chips) with `@/components/ui/Overline` (`<Overline>` for
   section eyebrows, `<Announcement>` for the hero line). Small status tags inside demo UIs become
   plain text with an icon. Buttons, cards, inputs and tab controls are not pills: keep them.
3. **Alignment.** Keep cal.com's `page-measure` grid. Left edges of eyebrow, heading, body and
   buttons must line up; columns must share top edges; nothing may overflow at 1440px, 1280px,
   1024px, 810px and 390px wide.
4. **Contrast.** Body and secondary text must stay readable: use `text-hp-body`/`text-hp-muted`
   tokens (dark theme muted is #9c9c9c). Never put text under ~4.5:1 contrast for its size.
5. **Honest content.**
   - No fake testimonials, customer logos, usage stats or press quotes.
   - Where cal.com shows customers or reviews, show MilePay's **demo scenarios** (labelled as
     examples) or product facts instead.
   - "Funded" means recorded in the escrow ledger. Never claim real bank transfers or real
     integrations: integrations are "on the roadmap".
   - No tech-stack names (Supabase, Next.js, …) anywhere except the architecture/security section.
   - Roles are always **Client** and **Contractor**. Currency is **PKR**.
6. **No cal.com brand assets.** Don't show cal.com's logo, name, photos (`/landing/film/*`,
   `/landing/stories/*`, `/landing/testimonials/*`, avatars) or customer logos. Use MilePay's:
   - `/milepay/logo.svg` (wordmark, 99×22) and `/milepay/tile.svg`, `/milepay/icon.svg` (lock tile)
   - `/milepay/p1.jpg`, `/milepay/p3.jpg`, `/milepay/p445.jpg` (1600×1000 work photos: laptop/phone)
   - `/milepay/logos/*.svg` (LinkedIn, Instagram, Facebook, X, YouTube, WhatsApp, Behance,
     Dribbble, GitHub, TikTok, Discord, Reddit)
   - Third-party app icons already in `/landing/apps/*` (Slack, Google Calendar, …) only for
     roadmap integrations.
   - Draw anything else as SVG or UI.
7. **Links.** "Try as Client" → `/demo/index.html?as=nm#/app`, "Try as Contractor" → `/demo/index.html?as=es#/app`,
   "Sign in" → `/demo/index.html#/signin`, "Get started" → `/demo/index.html#/signup`, "I'm hiring" →
   `/demo/index.html#/signup?role=client`, "I'm a freelancer" → `/demo/index.html#/signup?role=contractor`. The
   clickable prototype app lives in `public/demo/`; don't edit it.

## Section map (cal.com section → MilePay)

| Folder | cal.com | MilePay version |
|---|---|---|
| `Nav` | logo, mega-menus, Talk to sales, Sign in, Get started | MilePay wordmark (the photo "develops" inside it with `/milepay/p3.jpg`). Menus: **Product** (How it works, Escrow lock, Watermarked previews, Tax ledger, Activity log), **Who it's for** (Freelancers, Micro-agencies, Clients abroad, Local clients), **Security** (Server-checked steps, Insert-only log, Access control, Architecture), **Resources** (FAQ, Pricing, Prototype demo). Plain links: Pricing. Right side: "Try the demo" menu (Client / Contractor demo accounts) replacing Talk to sales, Sign in, Get started. Mega-menu images: MilePay photos or mini UI. |
| `AskCorner` | Ask Cal.com widget | "Ask MilePay": answers locally from the FAQ content; no API. |
| `Hero` | "Where [photo] people find [clock] the time to meet" | Announcement "NEW · Milestone escrow and tax ledger for PSEB freelancers". H1 **"Where every [photo] milestone gets paid [chip] on time."**: pixel-print photo chip cycles the 3 MilePay photos; the booking-slot widget becomes a milestone chip "Milestone 2 · PKR 150,000" cycling Draft → Funded (lock) → Submitted → Released (check), same motion; the clock widget becomes a lock that opens on Released or is dropped if the words fit better. Sub: "The client locks the money before you start. You get paid the day they approve." Buttons: "I'm hiring" / "I'm a freelancer" (same two-button style). Footnote: "Just looking? Open a demo account." Icon row: role/feature icons or remove. |
| `ProductTour` | macOS desktop + Safari booking page, scenes, logo strip | Same desktop scene; Safari shows **milepay.app/milestones/m2**: the milestone page (title "Final cut, colour, captions", PKR 150,000, watermarked preview, Approve & release, transaction log, tax breakdown). Scenes = the milestone moving Draft → Funded → Submitted → Released, plus the contractor's dashboard and the tax ledger. Menu bar shows "PKR 150,000 in escrow". Logo strip → "Where clients and contractors meet" with `/milepay/logos` (marked as where users come from, not customers). |
| `OneLink` | "Finding a time took a week of emails. Now it's one link." | **"Getting paid took a month of reminders. Now it's one lock."** The email thread becomes payment-chasing messages ("Any update on the invoice?", "Will pay next week", …) replaced by one MilePay lock card (Funded · PKR 150,000 · released on approval). |
| `CalAi` | "One assistant, wherever you ask." tabs Web app / Desktop / Slack / iMessage | **"One milestone. Both sides see the same truth."** Tabs: **Client**, **Contractor**, **Tax ledger**, **Activity log**: each window shows that MilePay screen (client review with Approve/Revision/Dispute, contractor dashboard with KPIs, ledger with export/domestic totals + Chain intact, log with hash chain). Keep the charts and animations: the trend chart becomes released PKR per month. |
| `Product` | 6 feature cards | **"Every way a milestone goes wrong, covered."** Cards: Escrow lock (money locked before work starts), Watermark until release, Revision meter (2 of 2 used), Scope check → paid change request (PKR 35,000), Dispute freeze, Insert-only log (hash chain). Each keeps its card's mini-demo motion with MilePay UI. |
| `Apps` | integrations hub | **"Clients and contractors, from wherever they already are."** Hub = MilePay tile in the middle; left = where clients come from (LinkedIn, Instagram, Facebook, X, YouTube, WhatsApp), right = where contractors come from (Behance, Dribbble, GitHub, TikTok, Discord, Reddit). List text from the prototype's `site.js` APP_TEXT. Note: "Share links and profile imports are on the roadmap. None is a live integration or partner." |
| `Agents` | "Give your agents a calendar." MCP, keys, agent chat | **"Try to cheat. The server says no."** The agent picker becomes attack picker: Release before approval (403 role guard), Skip a step (409 state machine), Open another client's contract (404 access control), Edit the ledger (403 insert-only). The chat/code shows the request and the refusal, typed like the original. |
| `Customers` | "Trusted by teams that meet at scale." story rows + quote | **"Built for the way Pakistan freelances."** Rows = demo scenarios, labelled "Example": EditSide Studio × Northwind Media (video, export), EditSide × Lumen Studios (podcast, export), EditSide × Karachi Threads (brand film, domestic), each with the numbers above. No quotes from real people; the quote figure shows product lines instead. |
| `Love` | wall of testimonials | **"Three money leaks. Closed."** Wall of short cards: disputes, scope creep, tax confusion, late payment, "small changes", unclear export tax… written as problem → MilePay fix, no names or avatars. Keep the wall layout and "Show more". |
| `Events` | "Hosting more than a meeting? Events takes the whole room." ticket demo | **"Same invoice. Very different tax."** The ticket demo becomes the tax demo: one PKR 150,000 milestone shown as Foreign client (export, 0.25%, PKR 375, keep 149,625) vs Local client (domestic, example rates, ~24,000, keep ~126,000). Same panels and motion. |
| `Discover` | "Open time on your calendar? Discover shows it…" | **"Open the hood. Every request, traced live."** The /architecture view: one request passing Auth session → Role guard → State machine → Tax function → Ledger, a live request feed (200 / 403 / 409), the two security layers. Tech names are allowed here. CTA "Open /architecture" → `/demo/index.html?as=es#/architecture`. |
| `Enterprise` | "Scheduling the whole company actually adopts." | **"For micro-agencies with a team."** Agency plan: 5 team seats, roles for teammates, dispute desk, monthly tax summary, plus security list (access control, insert-only log, server-only tax). CTA "See pricing" → `/demo/index.html#/pricing`. |
| `Faq` | FAQ + ask box | MilePay FAQ: the 8 Q&As from the prototype's `site.js` FAQ (Basics / Money and tax / Safety). Ask box answers locally. |
| `GetStarted` | "Scheduling for absolutely everyone." + app grid | **"Lock your next milestone."** "Free to start. Takes a minute." Buttons I'm hiring / I'm a freelancer. The grid below: MilePay features or the community logos. |
| `Footer` | link columns, status, theme, big photo "Cal.com" wordmark | Columns: Product, Who it's for, Security, Try it, Help. Status line "Prototype · demo data". Keep the theme switcher. The big photo-filled wordmark at the bottom says **MilePay** (use `/milepay/logo.svg` shape and MilePay photos). © 2026 MilePay · IntraTech 3.0 prototype. |

## How to work

- You own only your section folders under `src/components/sections/`. Shared, read-only:
  `src/components/ui/Overline.tsx`, `src/lib/*`, `src/styles/*`. Don't run `npm install`.
- Dev server (already running, don't restart): http://localhost:3200. One section alone:
  http://localhost:3200/preview/<Folder>. Whole page: http://localhost:3200/.
- Original cal.com behaviour for reference: http://localhost:4321/ (local mirror). The
  section's pre-MilePay code is in git: `git show HEAD:src/components/sections/<Folder>/…`.
- Use Claude in Chrome in **your own tabs** (`tabs_create_mcp`), close them when done; other
  workers share the browser. Check every viewport width listed in rule 3.
- `npx tsc --noEmit -p .` must show no errors in your files.
- Don't commit; the lead commits.
- Report: what each section now says and shows, what animation/interaction you kept or adapted,
  and anything you couldn't match.
