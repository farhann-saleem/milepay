// The tax function. In production this is a Postgres function; the browser only displays results.
import { TAX_RATES } from "./constants";
import type { CountryCode, IncomeType, TaxBreakdown } from "./types";

/** Tax on a gross amount for an income type. Each line is rounded to whole PKR. */
export function taxFor(type: IncomeType, gross: number): TaxBreakdown {
  const lines = TAX_RATES[type].map((r) => ({ key: r.key, label: r.label, rate: r.rate, amount: Math.round(gross * r.rate) }));
  const tax = lines.reduce((sum, line) => sum + line.amount, 0);
  return { type, gross, lines, tax, net: gross - tax };
}

/**
 * Income type, decided automatically from the client's country and the freelancer's PSEB status:
 * client in Pakistan → domestic; abroad + PSEB → export (0.25%); abroad without PSEB →
 * export_unregistered (example rate).
 */
export function incomeType(clientCountry: CountryCode, freelancerPseb?: string | boolean | null): IncomeType {
  if (clientCountry === "PK") return "domestic";
  return freelancerPseb ? "export" : "export_unregistered";
}
