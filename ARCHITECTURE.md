# MilePay — Architecture, Security & Freemium Stack

A live, visual version of this document is in the app at **`/architecture`** (`frontend/pages/system.js`).

---

## 1. Freemium stack

| Layer | Service (free tier) | Role |
|---|---|---|
| Frontend / hosting | **Next.js on Vercel** | Screens, role-aware routes, static + SSR |
| API | **Next.js route handlers** | Validation, rate limits, role guard, state machine |
| Database | **Supabase Postgres** | Data + Row-Level Security + DB functions/triggers |
| Auth | **Supabase Auth** | Sessions, user identity, role |
| Storage | **Supabase Storage** | Deliverable files; originals private until Released |

Day 1 ships a static prototype whose in-browser `server.js` enforces the exact same rules; Day 2 wires these services in for real.

---

## 2. Request flow (one request, end to end)

```
Browser (Next.js UI)
  → Auth session (Supabase Auth)            — who are you?
  → Role guard (Client / Contractor / System) [API route handler]
  → State machine (allowed transitions only)  [Postgres function]
  → Tax function (export vs domestic)         [Postgres function]
  → Postgres with Row-Level Security          — you only touch your own rows
  → ledger_entries (insert-only + SHA-256 hash chain)
  → request_log (feeds the live /architecture view)
```

Any disallowed step stops here and returns an error that is written to `request_log` (shown in red on `/architecture`).

---

## 3. API endpoints

| Method | Route | Allowed role | Effect |
|---|---|---|---|
| POST | `/contracts` | Contractor | Create a contract + milestones |
| POST | `/milestones/:id/fund` | Client | `draft → funded` |
| POST | `/milestones/:id/submit` | Contractor | `funded → submitted` |
| POST | `/milestones/:id/approve` | Client | `submitted → approved` (triggers system release) |
| POST | `/milestones/:id/revision` | Client | `submitted → funded` (counted) |
| POST | `/milestones/:id/dispute` | Client or Contractor | sets `disputed` flag (freezes transitions) |
| POST | `/milestones/:id/release` | **System only** | `approved → released`. A direct call is **BLOCKED (403)** and logged. |
| GET | `/ledger` | Own rows only | Tax ledger entries |
| GET | `/tax/:milestoneId` | Contract parties | Tax breakdown for a milestone |

Each route accepts **one role** and **one state change**. Nothing else.

---

## 4. Security boundaries

### Application level (what the app checks before doing anything)
- **Auth guard:** login session checked on **every** request.
- **Input validation** on every form and route (zod).
- **State rules:** no skipped steps — the state machine rejects illegal transitions with `403 illegal_transition`.
- **Rate limits** on money actions (fund / release).
- **Tax maths is never trusted from the browser** — computed server-side only.

### Architecture level (what holds even if the app has a bug)
- **Row-Level Security (RLS):** a user can only read/write rows for contracts they are part of.
- **Insert-only ledger:** a Postgres trigger blocks `UPDATE`/`DELETE` on `ledger_entries`.
- **Hash chain:** each ledger entry stores the SHA-256 of the previous one — any edit breaks the chain ("Chain intact" / "Tamper detected").
- **Secret keys only on the server** — `.env` isolation (see §5).
- **Originals private until release** — deliverable files served only after `Released`.

---

## 5. .env isolation (zero secrets in the repo)

- `.env*` is in `.gitignore` **before the first commit**. Verified: `git status` shows no `.env` file is ever staged.
- **Server-only secrets** (never exposed to the browser): `SUPABASE_SECRET_KEY`, `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`.
- **Browser-safe values** only, and only via the `NEXT_PUBLIC_` prefix: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Local `.env.local` lives under `backend/` and is git-ignored; secrets are set in the Vercel/Supabase dashboards for deployment.

---

## 6. Database tables (Day 2)

- `profiles(id, role, display_name, country, pseb_reg)`
- `contracts(id, client_id, contractor_id, client_country, income_type, revisions_included, created_at)`
- `milestones(id, contract_id, title, amount_pkr, state, revisions_used, disputed, preview_url, original_url)`
- `change_requests(id, milestone_id, note, amount_pkr, status)`
- `ledger_entries(id, milestone_id, event, actor_id, amount_pkr, data, prev_hash, hash, created_at)` — insert-only
- `tax_records(milestone_id, income_type, gross, rate, tax, net, ledger_entry_id)`
- `tax_rates(income_type, component, rate, label, updated_by)` — admin-editable
- `request_log(id, actor, method, path, status, reason, ms, created_at)` — feeds `/architecture`
