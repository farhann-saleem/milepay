// Formatting helpers. Pure; locale fixed to en-US for numbers so server and client agree.
// Date helpers format in the viewer's time zone, so only call them from client-rendered UI
// (everything user-specific is client-rendered anyway).

const NUMBER = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** "PKR 150,000". `compact` → "PKR 150K". `sign` → "+PKR 4,000" / "−PKR 4,000". */
export function formatPKR(amount: number, opts: { compact?: boolean; sign?: boolean; bare?: boolean } = {}): string {
  const abs = Math.abs(Math.round(amount));
  const num = opts.compact ? COMPACT.format(abs) : NUMBER.format(abs);
  const body = opts.bare ? num : `PKR ${num}`;
  if (opts.sign) return (amount > 0 ? "+" : amount < 0 ? "−" : "") + body;
  return amount < 0 ? "−" + body : body;
}

export const formatNumber = (n: number) => NUMBER.format(n);

/** "+4", "−2", "0": plain-text deltas (no pills). */
export function formatDelta(delta: number, money = false): string {
  if (money) return formatPKR(delta, { sign: true, compact: Math.abs(delta) >= 100_000 });
  return (delta > 0 ? "+" : delta < 0 ? "−" : "") + NUMBER.format(Math.abs(delta));
}

/** Percent from a rate: 0.0025 → "0.25%". */
export function formatRate(rate: number): string {
  return `${Number((rate * 100).toFixed(2))}%`;
}

const DAY = 86_400_000;

/** "Nov 28" (adds the year when it differs from `now`'s). Accepts ISO or YYYY-MM-DD. */
export function formatDate(iso: string | undefined, now?: number): string {
  if (!iso) return "";
  const d = parseDate(iso);
  const sameYear = now === undefined || new Date(now).getFullYear() === d.getFullYear();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

/** "Nov 28, 14:05". */
export function formatDateTime(iso: string | undefined): string {
  if (!iso) return "";
  const d = parseDate(iso);
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

/** "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago", then a date. */
export function formatRelative(iso: string | undefined, now: number): string {
  if (!iso) return "";
  const diff = now - parseDate(iso).getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  if (diff < DAY) return `${Math.floor(diff / 3_600_000)} h ago`;
  if (diff < 2 * DAY) return "yesterday";
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)} days ago`;
  return formatDate(iso, now);
}

/** "in 3 days", "today", "2 days late" for due dates (YYYY-MM-DD). */
export function formatDue(due: string | undefined, now: number): string {
  if (!due) return "";
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const days = Math.round((parseDate(due).getTime() - today.getTime()) / DAY);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1) return `in ${days} days`;
  return days === -1 ? "1 day late" : `${-days} days late`;
}

/** YYYY-MM-DD is a local calendar date; anything else is an instant. */
export function parseDate(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y!, m! - 1, d!);
  }
  return new Date(iso);
}

/** Local YYYY-MM-DD for a timestamp. */
export function toDateInput(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "EditSide Studio" → "ES", "Ayesha Khan" → "AK", "Northwind" → "NO". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}

/** Short hash for display: "1deeee…8d09". */
export function shortHash(hash: string, size = 6): string {
  return hash.length > size * 2 ? `${hash.slice(0, size)}…${hash.slice(-4)}` : hash;
}
