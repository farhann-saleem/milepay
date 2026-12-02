// Creates the demo accounts through the Supabase Auth admin API, then loads supabase/seed.sql.
// Usage: node scripts/seed.mjs   (reads backend/.env.local)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(
  readFileSync(join(root, '.env.local'), 'utf8').split('\n')
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
);
const URL = env.SUPABASE_URL, KEY = env.SUPABASE_SECRET_KEY, DB = env.SUPABASE_DB_URL;
const PASSWORD = env.DEMO_PASSWORD || 'MilePay-Demo-2026';
if (!URL || !KEY || !DB) throw new Error('Need SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_DB_URL in .env.local');

const users = [
  { email: 'ops@northwind.example',        display_name: 'Northwind Media',  role: 'client',     country: 'US' },
  { email: 'team@lumen.example',           display_name: 'Lumen Studios',    role: 'client',     country: 'GB' },
  { email: 'hello@karachithreads.example', display_name: 'Karachi Threads',  role: 'client',     country: 'PK' },
  { email: 'jo@brightside.example',        display_name: 'Brightside Media', role: 'client',     country: 'CA' },
  { email: 'hello@editside.example',       display_name: 'EditSide Studio',  role: 'contractor', country: 'PK', pseb: 'PSEB-F-21837' },
  { email: 'auditor@milepay.example',      display_name: 'MilePay Auditor',  role: 'contractor', country: 'PK' }, // promoted to admin by seed.sql
];

for (const u of users) {
  const { email, ...meta } = u;
  const r = await fetch(`${URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true, user_metadata: meta }),
  });
  const body = await r.json().catch(() => ({}));
  if (r.ok) console.log('created', email);
  else if (/already|exists|registered/i.test(JSON.stringify(body))) console.log('exists ', email);
  else { console.error('FAILED', email, r.status, body); process.exit(1); }
}

execFileSync('psql', [DB, '-v', 'ON_ERROR_STOP=1', '-q', '-f', join(root, 'supabase', 'seed.sql')], { stdio: 'inherit' });
console.log('seed done');
