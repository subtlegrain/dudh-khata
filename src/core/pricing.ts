import type { Entry, Rate } from './types';

/** Rates sorted oldest first. */
export function sortRates(rates: Rate[]): Rate[] {
  return [...rates].sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
}

/** The rate in force on `date`: the newest one whose start date is on or before it. */
export function rateFor(date: string, rates: Rate[]): Rate | undefined {
  let best: Rate | undefined;
  for (const r of rates) if (r.from <= date && (!best || r.from > best.from)) best = r;
  return best;
}

/**
 * Paisa per litre for one milking.
 * flat:   rate.perLitre
 * fatsnf: fat% × fatRate + SNF% × snfRate (fat/snf stored in tenths of a percent)
 * Returns null when the milking cannot be priced (fat/SNF mode but the slip values are missing).
 */
export function pricePerLitre(e: Pick<Entry, 'fat' | 'snf'>, rate: Rate): number | null {
  if (rate.mode === 'flat') return rate.perLitre;
  if (e.fat == null || e.snf == null) return null;
  return Math.round((e.fat * rate.fatRate + e.snf * rate.snfRate) / 10);
}

/** Paisa owed for one milking, rounded to the nearest paisa; null if it cannot be priced. */
export function entryAmount(e: Entry, rates: Rate[]): number | null {
  if (e.ml === 0) return 0;
  const r = rateFor(e.date, rates);
  if (!r) return null;
  const ppl = pricePerLitre(e, r);
  if (ppl == null) return null;
  return Math.round((e.ml * ppl) / 1000);
}
