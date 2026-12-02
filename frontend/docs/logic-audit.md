# Logic audit (2 Dec 2026)

This is the read-only audit of roles, flows, buttons and text. Paths are relative to `src/`, and line
numbers may have drifted a few lines.

## The one relationship line (use it everywhere)

**"The client locks the money. The freelancer does the work. The client approves, and the freelancer gets paid."**

Short form: **"Client funds → Freelancer submits → Client approves → Freelancer paid."**

Put it in:

- the hero subline
- the sign-up role cards
- the first onboarding step for each role
- the dashboard first-time hero
- the footer tagline
- a role line under every milestone title ("You're the client: you fund and approve" / "You're the freelancer: you submit the work")

Everywhere else, say "client" and "freelancer" by name. Use "you" only on screens that clearly belong to one side.

## P0: wrong person, or a flow that can't be finished

1. **A freelancer invited by a client can't sign up.**
   - Cause: `lib/milepay/routes.ts:23-24` builds every invite as `/signup?role=client&invite=…`, and `components/app/kit/NewContract.tsx:100` and `app/(app)/dashboard/OverviewView.tsx:55` use it for both sides. SignUpView then hides the role picker and prefills the inviter's name.
   - Fix: `routes.invite(contractId, inviteeRole, email)`. In SignUpView, set the role from whether the invitee is the contract's client or freelancer, and prefill the invitee's name, not the inviter's.
   - The card reads "{inviter} (client) wants to hire you", or "{inviter} (freelancer) sent you a contract".
2. **A freelancer who arrives from an invite has no step to accept it.**
   - Cause: freelancer onboarding step 2 asks them to create a new contract instead.
   - Fix: when a pending contract has `freelancer === me && createdBy !== me`, replace steps 2 and 3 with "{Client} invited you" (Accept, or Decline / Ask for changes), then go to the dashboard.
3. **A client with no invitation gets a stranger's invitation.**
   - Cause: `ClientOnboarding.tsx` calls `createDemoInvitation`, so a stranger (Ayesha Khan) "invites" them with a fixed "Website redesign" brief.
   - Fix: make "Invite your freelancer" the main path (name, email, first milestone, through `actions.createContract`), with "Try a sample invitation" as the secondary option. A sample invitation must fit the client's chosen work type (`lib/milepay/store.ts` `createDemoInvitation`).
4. **Both roles see the other side's buttons on the milestone page.**
   - Cause: `components/app/milestone/ActionsPanel.tsx` "Test the rules" (RuleTester) shows Fund, Submit, Approve and Release now to both roles, and these are real engine calls.
   - Fix: remove RuleTester from the milestone page. `/architecture` already demos attacks.
5. **A party to a dispute can resolve it.**
   - Cause: `components/app/milestone/MilestoneHeader.tsx:178` shows "Resolve as admin (demo)" to the people in the dispute.
   - Fix: remove it from the milestone page. If needed, it lives on `/architecture` as an admin demo.
6. **"Reply to a dispute" leads nowhere.**
   - Cause: there is no reply route (`lib/milepay/selectors.ts:710,373`, `components/app/kit/data.ts:53`).
   - Fix: rename it "Dispute open · waiting for admin", treat it as waiting (not actionable), and use the verb "View".
7. **"Ask for changes" is a dead end.**
   - Cause: the engine can't edit and resend terms, and the freelancer never sees the note.
   - Fix: either show the note to the freelancer on the pending contract with "Edit terms and resend", or replace "Ask for changes" with "Decline".
8. **The freelancer's action panel says "Waiting for {client}" when the freelancer must quote a change request (m2).**
   - Fix: title it "Quote the change request" with the line "{client} asked for new work. Price it below.", linked to `#revisions`.

## Sign up and sign in

- **Role cards:** "I'm hiring" / "I'm a freelancer" never name the role.
  - Titles: "I'm a client (hiring)" / "I'm a freelancer".
  - Lines: "I lock the money and approve the work." / "I do the work and get paid."
- **Demo note shown twice:** "A demo: no passwords, no real money." duplicates the frame footer. Keep one.
- **Invite to an existing account:** if the invite email already has an account, show "Sign in to see the contract", linking to `/signin?next=/milestones/<first>`.

## Freelancer onboarding (4 steps)

- **"They lock the money before you start."** → "Your client locks the money before you start."
- **"{client} locks the money, then you start."** → "{client} accepts, locks the money, then you start."
- **Revisions:** they are fixed at 2 and never shown. Add a "Revisions included" stepper (default 2). `kit/NewContract.tsx` also fixes it at 2.
- **"Open it as your client":** it opens signed in as the freelancer. Remove it, or label it "Preview the invite".
- **PSEB "Not yet":** say what it means. "Cuts tax on foreign work to 0.25%. Without it, 1% (example)."

## Client onboarding (3 steps)

- **Country:** an invited client can change the country, but the contract keeps the freelancer's choice, and that decides the tax. Lock the country to `contract.country` for invited clients, or recompute it on accept.
- **Invitation step:** add one line: "{n} revisions per milestone · {Work type}: you see a protected preview until you approve."
- **Note after accepting:** "Accepting charges nothing."

## Freelancer dashboard and pages

- **KPI and next-step card disagree:** the KPI "Waiting for you 5" counts milestone rows, while the next-step card says "1 of 4" tasks. Base both on the same task list, or show a pending contract as one row.
- **/clients "Needs attention":** it counts clients waiting for funding (that's the client's move). Put funding in a waiting group, and add a "Your move" health when any row needs the freelancer.
- **Invitation header (m9):** "Waiting for acceptance" → "Needs your acceptance" when you can accept. Otherwise "Waiting for {other} to accept".
- **/ledger:** hide tabs with a count of 0, e.g. "Export, not PSEB 0" for a registered freelancer.

## Client dashboard and pages

- **/payments:** "Locked 7" counts past fundings. Rename it "Funded".
- **ReviewQueue "You pay exactly PKR 150,000" when it's already locked:** → "Nothing more is charged. {name} gets PKR 149,625 after PKR 375 tax."
- **ReviewQueue "Delivered":** → "Submitted".
- **Preview resolution:** the preview is "720p" in the payments queue and "540p" on the milestone page. Use one.
- **`kit/Lately.tsx` "You only pay for work you approve":** → "Money is released only when you approve."
- **"Due 16 days late" on a submitted milestone:** show "Submitted {date}" instead.

## Both roles

- **`milestone/TaxPanel.tsx`:** "Client in United States, PSEB registered" reads as if the client is registered.
  - Freelancer: "Client abroad, you're PSEB registered: 0.25% final tax."
  - Client: "{freelancer} is PSEB registered: 0.25% final tax."
- **Watermark, banner and hint "unpaid":** the client already paid into escrow. → "MilePay · not approved yet".
- **`kit/previews.tsx` inbox first-time preview:** it shows "Approve" to freelancers. Show "Waiting for approval" instead.
- **`kit/previews.tsx` locked amount:** one preview shows "60,000 of 150,000 locked" and another "60,000 of 210,000". Use one total.
- **`kit/PageFirstTime.tsx` client card:** the title "Lock your first milestone" doesn't fit the button "Try a sample invitation". → "See the whole flow".

## Homepage

- **Role wording:**
  - `sections/OneLink/data.ts:65`: "Lock the money before you start" → "Your client locks the money before you start".
  - `sections/GetStarted/data.ts:4`: "Lock your next milestone." sits above the freelancer button → "Start your next milestone safely."
  - `sections/Product/demos.tsx` "pays/paid" where approval is meant; `sections/Product/data.ts` "Watermark until paid" → "until approved".
  - "pay for work they have approved" (Faq/data.ts, AskCorner/faq.ts, Nav/data.ts) → "money is released only for work they approve".
  - `sections/Apps/data.ts` "client releases payment" → "client approves, MilePay releases".
  - `sections/CalAi/windows/ContractorDashboard.tsx` "Contractor account." → "Freelancer account."
  - ProductTour scenes: label them "Client view" / "Freelancer view".
- **Facts:**
  - The 0.25% claims must mention the PSEB condition (unregistered: 1% example): Faq/data.ts, AskCorner/faq.ts, Events/index.tsx.
  - Several places show 4 states with no Approved (Hero/MilestoneChip.tsx, Customers/data.ts, Nav/data.ts, ProductTour/data.ts). Show all 5 states where it fits, or call them "Submitted" rather than "Delivered".
  - Error codes: release before approval is 403 `forbidden_role` (`sections/Agents/data.ts`); a skipped step is 409, not 403 (`sections/GetStarted/data.ts`).
- **Links to the old `/demo/` prototype:**
  - ledger → `/signin?next=/ledger`
  - architecture → `/architecture`
  - pricing → `/#agencies`
  - FAQ → `/#faq`
  - how → `/#how-it-works`
  - m2 → `/signin?next=/milestones/m2`
  - "Prototype demo" → `/signin`
  - These are in Nav/data.ts, Footer/data.ts, Hero/data.ts, Events/index.tsx, GetStarted/data.ts, Enterprise/data.ts, Agents/Intro.tsx and Discover/data.ts.
- **Wrong link:** `sections/Nav/data.ts` "Disputes" points at Pricing → `/#features`.
- **Text to cut:** the Hero badge line, the ProductTour logo cloud, OneLink's "Funded means…" note, the GetStarted facts row, the Enterprise security paragraph, and the Footer STATUS/FACTS lines. Keep the Apps section (the user asked to keep it).

## Text to cut in the app

- **Remove:**
  - the sidebar "Demo data" card (keep one demo note in the footer)
  - `milestone/ActivityLog.tsx` "Rows are only added, never edited…" ("Chain intact" is enough)
  - the duplicated dispute explanations in ActionsPanel
  - the LedgerView description
  - the hint lines under the KPI labels on the Overview
- **Change:**
  - `ActionsPanel.tsx` → "Accept to start. Nothing is charged."
  - The milestone video preview's demo-player line → "Downloads unlock on release."

## Links and buttons

- Signed-in pages: no `href="#"`, no 404s, no buttons without a handler, and nothing covered (checked in Chrome).
- Homepage: only the `/demo/` links above.
