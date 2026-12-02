# Team setup: clone, run, push, deploy

For the second team member. About 10 minutes the first time.

## 1. Get access

1. Farhan adds you as a collaborator: GitHub → `farhann-saleem/milepay` → Settings → Collaborators → Add your GitHub username.
2. Accept the invite email.
3. Push from **your own** GitHub account. The hackathon checks that both members commit.

## 2. Clone and install

```bash
git clone https://github.com/farhann-saleem/milepay.git
cd milepay/frontend
npm install
```

Needs Node.js 20.9 or newer (`node -v`).

## 3. Environment variables

Farhan sends you a private file (`.env.team`). **Never commit it and never paste it in a public chat.**

Save it as `frontend/.env.local`:

```bash
cp ~/Downloads/.env.team frontend/.env.local
```

What each variable does (also in `frontend/.env.example`):

| Variable | Where it is used | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | browser (Supabase Auth) | no, safe in the browser |
| `SUPABASE_URL` | server | no |
| `SUPABASE_SECRET_KEY` | server only (`/api/mp`, `/api/signup`) | **yes**: never prefix it with `NEXT_PUBLIC_` |

`.env*` files are gitignored, so `git add -A` will not pick them up. Check with `git status` before every commit anyway.

## 4. Run it locally

```bash
cd frontend
npm run dev          # http://localhost:3200
```

Sign in with a demo account button (password `MilePay-Demo-2026`) or create a new account.

Local and live use the **same Supabase database**, so what you do locally shows up on the live site too. To put the demo data back to the start: sign in as any demo account → avatar menu → **Reset demo data**.

## 5. Push your changes

```bash
git checkout -b your-feature        # or work on main if you agreed to
git add <the files you changed>
git commit -m "What you changed and why"
git push origin your-feature        # then open a pull request, or push main directly
```

Before pushing, run `git status` and make sure no `.env` file and no `client_secret_*.json` is listed.

## 6. Deploy

| Host | How it updates |
|---|---|
| **Modal** (main live link) | Not connected to GitHub. Someone logged in to the Modal account runs `~/.venvs/modal/bin/modal deploy deploy/modal_app.py` from the repo root. Takes about 1 minute. |
| **Vercel** (`milepay-frontend.vercel.app`) | Connected to GitHub: every push to `main` deploys. Project settings: Root Directory `frontend`, Framework Next.js, plus the 4 variables above. |

## 7. Where things are

- Pages: `frontend/src/app/(app)/…`
- Backend API: `frontend/src/app/api/mp/route.ts` → `frontend/src/lib/milepay/server-state.ts`
- Rules (state machine, tax, ledger): `frontend/src/lib/milepay/engine.ts`, `tax.ts`, `constants.ts`
- Browser store (talks to the API): `frontend/src/lib/milepay/store.ts`, `remote.ts`
- Database SQL: `backend/supabase/migrations/002_app_state.sql`

## 8. If something breaks

| Symptom | Fix |
|---|---|
| "Sign in first" on every action | Your session expired: sign out and sign in again. |
| "Database unavailable" | Wrong or missing `SUPABASE_SECRET_KEY` in `frontend/.env.local`. |
| Google sign-in error | Your Gmail must be added as a test user in Google Cloud → Google Auth Platform → Audience. |
| Vercel shows 404 | Root Directory isn't `frontend` or Framework isn't Next.js. Fix it in project settings and redeploy. |
