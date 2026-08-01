/** Whole-dollar money, stored and handled as integers. */

/**
 * Parses a lenient dollar amount into a positive whole number of dollars.
 * `$50,000`, `50000`, ` 1000 ` all parse. Decimals, zero, negatives, and words
 * are rejected (returns null).
 */
export function parseAmount(input: string): number | null {
  const cleaned = input.trim().replace(/[$,\s]/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

export function formatMoney(n: number): string {
  return `$${n.toLocaleString('en-US')}`;
}
