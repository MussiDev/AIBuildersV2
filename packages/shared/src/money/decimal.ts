import Decimal from "decimal.js";

/**
 * Money primitives for the whole product. Every monetary amount is a
 * `Decimal` (decimal.js, the same engine behind Prisma.Decimal) or a decimal
 * string — NEVER a JS `number`/`float` (RNF-11, Constitución: aritmética
 * decimal exacta). This module is pure domain: no infrastructure, fully
 * unit-testable, reused by backend and frontend.
 */

// Bankers vs half-up: the spec's rounding examples ($10/3 → 3,34/3,33) are
// handled by the split algorithm, not by rounding here. For canonical storage
// we round half-up, the least surprising for currency display.
Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export type MoneyInput = string | Decimal;

/** Number of decimal places persisted for every amount: NUMERIC(19,2). */
export const MONEY_SCALE = 2;

/** Build a Decimal from a decimal string or an existing Decimal. */
export function money(value: MoneyInput): Decimal {
  return value instanceof Decimal ? value : new Decimal(value);
}

export function add(a: MoneyInput, b: MoneyInput): Decimal {
  return money(a).plus(money(b));
}

export function subtract(a: MoneyInput, b: MoneyInput): Decimal {
  return money(a).minus(money(b));
}

export function sum(values: MoneyInput[]): Decimal {
  return values.reduce<Decimal>((acc, v) => acc.plus(money(v)), new Decimal(0));
}

/** -1 if a < b, 0 if equal, 1 if a > b. */
export function compare(a: MoneyInput, b: MoneyInput): -1 | 0 | 1 {
  return money(a).comparedTo(money(b)) as -1 | 0 | 1;
}

export function equals(a: MoneyInput, b: MoneyInput): boolean {
  return money(a).equals(money(b));
}

/** > 0 (FR-028). */
export function isPositive(value: MoneyInput): boolean {
  try {
    return money(value).greaterThan(0);
  } catch {
    return false;
  }
}

/** At most two decimal places (FR-030). Works on the raw input string. */
export function hasValidScale(value: string): boolean {
  const match = /^-?\d+(?:\.(\d+))?$/.exec(value.trim());
  if (!match) return false;
  const decimals = match[1];
  return decimals === undefined || decimals.length <= MONEY_SCALE;
}

/** Valid monetary amount for input: numeric, > 0, and <= 2 decimals. */
export function isValidAmount(value: string): boolean {
  if (typeof value !== "string" || value.trim() === "") return false;
  if (!hasValidScale(value)) return false;
  return isPositive(value);
}

/** Canonical persisted string form: exactly two decimals (e.g. "250.00"). */
export function toStorageString(value: MoneyInput): string {
  return money(value).toFixed(MONEY_SCALE);
}

/**
 * es-AR presentation: '.' as thousands separator, ',' as decimal separator.
 * Built from the canonical string so no `number` conversion ever happens.
 */
export function formatEsAr(value: MoneyInput): string {
  const fixed = toStorageString(value);
  const negative = fixed.startsWith("-");
  const [intPart, decPart] = (negative ? fixed.slice(1) : fixed).split(".");
  const grouped = intPart!.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}${grouped},${decPart}`;
}
