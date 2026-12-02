// Creates a Supabase Auth login for every demo account in the app's seed (frontend/src/lib/milepay/seed.ts).
// Usage: node backend/scripts/seed-demo-auth.mjs   (reads backend/.env.local)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const env = Object.fromEntries(readFileSync(join(root, 'backend', '.env.local'), 'utf8').split('\n')
  .filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const URL = env.SUPABASE_URL, KEY = env.SUPABASE_SECRET_KEY, PASSWORD = env.DEMO_PASSWORD || 'MilePay-Demo-2026';
const seed = readFileSync(join(root, 'frontend', 'src', 'lib', 'milepay', 'seed.ts'), 'utf8');
const emails = [...new Set([...seed.matchAll(/email: "([^"]+@[^"]+\.example)"/g)].map((m) => m[1]))];
console.log(emails.length, 'demo accounts');
for (const email of emails) {
  const r = await fetch(`${URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true, user_metadata: { demo: true } }),
  });
  const b = await r.text();
  console.log(r.ok ? 'created' : /already|exists|registered/i.test(b) ? 'exists ' : 'FAILED ' + r.status + ' ' + b.slice(0, 120), email);
}
