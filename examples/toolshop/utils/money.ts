/** Money helpers for the Toolshop demo, which shows US prices ("$1,234.50"). Not for other formats. */
/** Turns "$1,234.50" or "1234.5" into 1234.5. Returns NaN if there is no number. */
export function parseMoney(text: string): number {
  const cleaned = text.replace(/[^0-9.-]/g, '');
  return cleaned === '' ? Number.NaN : Number(cleaned);
}

/** Formats a number as US dollars: 1234.5 → "$1,234.50". */
export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

/** Adds amounts without floating-point surprises (0.1 + 0.2 → 0.3). */
export function sumMoney(...amounts: number[]): number {
  return Math.round(amounts.reduce((total, a) => total + a * 100, 0)) / 100;
}
