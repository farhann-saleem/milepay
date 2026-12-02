# MilePay backend

Supabase only. No separate server. Postgres enforces every rule, Supabase Auth handles sign-up and sign-in, and deliverable files go to Supabase Storage.

```
Browser ── supabase-js (user's JWT) ──► Supabase
                                         ├─ Auth      sign-up / sign-in, JWT carries the user id
                                         ├─ PostgREST reads: SELECT only, filtered by Row-Level Security
                                         │            writes: RPC to SECURITY DEFINER functions only
                                         ├─ Postgres  state machine, tax, insert-only hash-chained ledger
                                         └─ Storage   private "deliverables" bucket, policy-guarded
```

## For the frontend

Load two scripts and create the client:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>
<script src="milepay-client.js"></script>
<script>
  const api = MilePay.create({ url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY });
</script>
```

The publishable key is safe in the browser. RLS and the function grants are what protect the data.

Every write returns the prototype's `MP.api()` shape: `{ ok, status, code, note, data }`.

| Prototype (`frontend/server.js`) | Real backend (`client/milepay-client.js`) |
|---|---|
| `MP.signup(b)` | `api.signUp({ name, email, password, role, country, pseb })` |
| `MP.login(email)` | `api.signIn(email, password)` |
| `?as=` demo login | `api.signInDemo('northwind' \| 'lumen' \| 'karachi' \| 'brightside' \| 'editside' \| 'auditor')` |
| `MP.db.contracts` / `milestones` | `api.contracts()` (milestones and both parties embedded), `api.contract(id)` |
| milestone screen | `api.milestone(id)` (contract, deliverables, change requests, tax record, ledger) |
| `POST /contracts` | `api.createContract({ otherName, otherEmail, title, country, pseb, revisions, milestones: [{ title, amount }] })` |
| `POST /contracts/:id/accept\|decline` | `api.acceptContract(id)` / `api.declineContract(id)` |
| `POST /milestones/:id/fund` | `api.fund(id)` |
| `POST /milestones/:id/submit` | `api.submit(id, file, previewFile?)` (uploads, then submits) |
| `POST /milestones/:id/approve` | `api.approve(id)` (the System releases in the same transaction) |
| `POST /milestones/:id/revision` | `api.revision(id, note)` (202 = became a paid change request) |
| `POST /milestones/:id/dispute` / `resolve` | `api.dispute(id, note)` / `api.resolveDispute(id)` (admin) |
| `POST /milestones/:id/release` | `api.release(id)` (always 403: the blocked-attempt demo) |
| `POST /change-requests/:id/quote` | `api.quoteChangeRequest(id, amount)` |
| `POST /ledger/tamper` | `api.tamper()` (a real UPDATE, refused by the trigger) |
| `MP.verifyChain()` | `api.verifyChain()` |
| `MP.taxFor()` | `api.taxPreview(country, amount)` (server-calculated) |
| `/architecture` live feed | `api.requests()` (poll every 2 s) |
| file link | `api.fileUrl(path)` (signed URL, 2 min) |

Demo accounts all use the password `MilePay-Demo-2026`.

## Security, in one place

- **Reads**: `SELECT` is the only privilege app users have. RLS policies return only the contracts you are a party to.
- **Writes**: no `INSERT`/`UPDATE`/`DELETE` policies exist. Every change goes through a `SECURITY DEFINER` function that checks the session, role, visibility, state and contract status, in that order. Internal helpers (release, tax, logging) cannot be called from the API.
- **Release**: there is no path for any user to release money. Only `mp_action('approve')` releases, inside the same transaction.
- **Ledger**: triggers refuse `UPDATE`, `DELETE` and `TRUNCATE`. Each row stores the SHA-256 hash of the previous row, and `mp_verify_chain()` recomputes the whole chain.
- **Tax**: computed only in `mp_tax()` from the admin-owned `tax_rates` table. The browser never sends tax numbers.
- **Files**: private bucket. Only the contractor can upload, and only while the milestone is Funded. The client can open previews after submit, and the clean original only after Released.
- **Sign-up**: the role comes from the sign-up form but can only be `client` or `contractor`. Admin is never self-assignable.
- **Secrets**: the secret key and DB URL stay in `backend/.env.local` (gitignored) and are used only by `scripts/seed.mjs`.

## Setup (once per Supabase project)

```bash
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/001_schema.sql
node scripts/seed.mjs
```
