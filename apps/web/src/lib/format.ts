import { formatEsAr } from "@app/shared";

/** Presentation of a stored decimal amount with its currency (es-AR). */
export function money(amount: string, currencyCode: string): string {
  return `${currencyCode} ${formatEsAr(amount)}`;
}

/** Short human date from an ISO string (es-AR). */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}
