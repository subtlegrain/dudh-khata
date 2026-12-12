import { describe, expect, it } from 'vitest';
import { adToBs, bsToAd, daysInBsMonth, addDays } from '../src/core/bs';

// Required anchor pairs, checked in both directions.
const PAIRS: [number, number, number, string][] = [
  [2080, 1, 1, '2023-04-14'],
  [2081, 1, 1, '2024-04-13'],
  [2082, 1, 1, '2025-04-14'],
  [2072, 1, 12, '2015-04-25'],
  [2072, 6, 3, '2015-09-20'],
];

describe('BS <-> AD (nepali-date-converter 3.4.2)', () => {
  for (const [y, m, d, ad] of PAIRS) {
    it(`${y}-${m}-${d} BS = ${ad} AD`, () => {
      expect(bsToAd(y, m, d)).toBe(ad);
      expect(adToBs(ad)).toEqual({ y, m, d });
    });
  }

  it('month lengths are 29..32 and a year sums to 365/366', () => {
    let total = 0;
    for (let m = 1; m <= 12; m++) {
      const n = daysInBsMonth(2082, m);
      expect(n).toBeGreaterThanOrEqual(29);
      expect(n).toBeLessThanOrEqual(32);
      total += n;
    }
    expect([365, 366]).toContain(total);
  });

  it('last day of a BS month + 1 is the 1st of the next', () => {
    const last = daysInBsMonth(2082, 4);
    const iso = bsToAd(2082, 4, last);
    expect(adToBs(addDays(iso, 1))).toEqual({ y: 2082, m: 5, d: 1 });
  });

  it('Chaitra end rolls into the next BS year', () => {
    const last = daysInBsMonth(2081, 12);
    expect(adToBs(addDays(bsToAd(2081, 12, last), 1))).toEqual({ y: 2082, m: 1, d: 1 });
  });
});
