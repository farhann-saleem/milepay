# MilePay

**Milestone escrow + tax-compliance ledger for Pakistan's freelancers and micro-agencies.**

> *"No pay without work. No work without pay."*
> The client locks the money into escrow before work starts. The contractor delivers. The client approves, which releases the money. Every step is enforced by the server, export vs domestic tax is calculated automatically, and every event is written to a log nobody can edit.

Think of it like Daraz holding your money until the parcel arrives — MilePay does that for freelancers, and works out their tax too.

- **Event:** IntraTech 3.0 — Web Design & Development (Vibe Coding Edition 2026).
- **Problem chosen:** #2 — *PSEB Freelancer & Micro-Agency Milestone Escrow & Tax Ledger* (FinTech).
- **Stack:** Next.js (App Router) · Supabase Auth + Postgres · hosted on Modal (Vercel as second host). Freemium tiers only.
- **Live app:** **https://farhansaleem-342-g--milepay-web.us-east.modal.run** · `/architecture` shows the stack and live request feed.
- **Demo accounts:** the buttons on `/signin` (password for all: `MilePay-Demo-2026`).
- **Team setup:** see [TEAM_SETUP.md](TEAM_SETUP.md).

---

## 1. The problem

Pakistani software agencies and freelancers lose money to three recurring leaks:

1. **Payment disputes** — a client takes the final deliverable and disappears without paying.
2. **Scope creep** — "just one more small change" repeated until the job is unpaid overtime.
3. **Tax confusion** — separating IT **export** revenue (eligible for PSEB's 0.25% final tax) from **domestic** invoices that carry local sales tax and withholding.

MilePay is the rules layer that fixes all three: money is locked up front, revisions are counted, and tax is computed correctly per contract.

MilePay is **not** a marketplace. It is for clients you already found yourself (Instagram, WhatsApp, referrals). *The escrow, without the marketplace.*

---

## 2. User roles

| Role | What they do | What they can see |
|---|---|---|
| **Client** | Hires and funds milestones, reviews deliverables, approves work, requests revisions, raises disputes. | Only their own contracts. |
| **Contractor** | Freelancer or micro-agency. Creates contracts, submits deliverables, reads their tax ledger. | Only their own contracts. |
| **System** | Performs the **release** automatically after approval (not a human). | — |
| **Auditor / Admin** *(optional)* | Read-only view of ledgers; sets the domestic tax rates. | Read-only. |

Access is isolated per role with Supabase Row-Level Security plus a role guard in the API — a client can never act as a contractor, and neither can see the other's contracts.

---

## 3. Core workflow (one milestone)

Strict, server-enforced states. **No step can be skipped.**

```
Draft ─(client funds)→ Funded ─(contractor submits)→ Submitted ─(client approves)→ Approved ─(system)→ Released
                           ▲                               │
                           └────── revision (counted) ─────┘
```

| State | Who moves it | What happens |
|---|---|---|
| **Draft** | Both | Scope, price and included revisions are agreed. |
| **Funded** | Client | Amount recorded in escrow; work may start. |
| **Submitted** | Contractor | Deliverable uploaded; client sees a **watermarked** preview. |
| **Approved** | Client | Client accepts the work. |
| **Released** | System (auto on approval) | Money released, watermark removed, tax entry written. |

**Allowed transitions only** (anything else returns `403 illegal_transition` and is logged):
`draft→funded` · `funded→submitted` · `submitted→approved` · `submitted→funded` (revision) · `approved→released` (system).

---

## 4. Business rules

- **State machine is law.** The server rejects any transition not in the list above. Calling `/release` before approval is **blocked** and logged (demoed live on `/architecture`).
- **Tax is server-calculated, never trusted from the browser:**
  - **Export** (client abroad + contractor PSEB-registered): **0.25% PSEB final tax** on the gross.
  - **Domestic** (client in Pakistan): local **sales tax + withholding**. ⚠️ Shown as *"example rates, set by admin"* and stored in a `tax_rates` table until the exact official rates are verified — never presented as legal advice.
  - Income type is decided automatically from the contract (client country + PSEB registration).
- **Revisions are counted.** Included revisions (e.g. 2) are tracked server-side. A revision moves the milestone `submitted → funded`. After the included revisions run out, the next request becomes a **paid change request** (a new milestone that must be funded). A note asking for genuinely new work ("add a trailer") is flagged as **new scope**.
- **Watermark until release.** The client sees a low-res, "PAYLOCK · UNPAID" watermarked preview. The clean file is served only after **Released**.
- **Immutable ledger.** `ledger_entries` is insert-only (a DB trigger blocks UPDATE/DELETE) with a SHA-256 hash chain, so any tampering breaks the chain.
- **Disputes** set a `disputed` flag that freezes all transitions until an admin resolves it — a flag, not a sixth state, so the five states stay exact.
- **Money is recorded, not moved.** Per the brief, no external payment gateway is required: "Funded" means the amount is recorded in the escrow ledger. MilePay never claims real bank transfers.

---

## 5. Repository layout

```
intra-tech/                    ← repo root (github.com/farhann-saleem/milepay)
├── frontend/                  ← the app (Next.js). Deploy root for Vercel and Modal.
│   ├── src/app/               ← pages: landing, /signin, /signup, /dashboard, /milestones, /ledger, /architecture …
│   ├── src/app/api/mp/        ← THE backend: verifies the Supabase session, runs the engine on the server
│   ├── src/app/api/signup/    ← creates confirmed Supabase Auth accounts (secret key stays on the server)
│   ├── src/lib/milepay/       ← engine (state machine, tax, hash chain), store, selectors, hooks
│   └── .env.example           ← the variables you need (no values)
├── backend/
│   ├── supabase/migrations/002_app_state.sql  ← what the live app uses (state + insert-only ledger)
│   ├── supabase/migrations/001_schema.sql     ← full relational design (tables + RLS + SQL state machine)
│   └── scripts/seed-demo-auth.mjs             ← creates the demo logins
├── deploy/modal_app.py        ← one-command deploy to Modal
├── README.md                  ← this file
├── ARCHITECTURE.md            ← stack, API, security
└── TEAM_SETUP.md              ← how a teammate clones, runs, pushes and deploys
```

**How a request flows:** browser → Supabase Auth (JWT) → `POST /api/mp` → the server verifies the JWT with Supabase, finds your account, runs the engine (role guard → visibility → state machine → tax → hash-chained ledger), saves to Postgres, copies the ledger event into the insert-only `mp_ledger` table, and returns **only your rows**. The browser runs the same rules locally for an instant screen, but the server's answer always wins.

---

## 6. Team

- **Format:** Duo. Both members push commits from their own GitHub accounts.
- See `ARCHITECTURE.md` and the live `/architecture` page for the stack and security model.
