import { describe, expect, it } from 'vitest';
import { addDays, adToBs, bsToAd, daysInBsMonth } from '../src/core/bs';
import { nextPeriod, periodOf, prevPeriod } from '../src/core/periods';

describe('payment periods across BS month ends', () => {
  it('15-day: day 15 and day 16 fall in different periods', () => {
    const a = periodOf(bsToAd(2082, 4, 15), '15');
    const b = periodOf(bsToAd(2082, 4, 16), '15');
    expect(a.key).toBe('2082-04-A');
    expect(b.key).toBe('2082-04-B');
    expect(addDays(a.end, 1)).toBe(b.start);
  });

  it('15-day: second half runs to the real last day of the BS month, then the next month starts', () => {
    for (const m of [1, 2, 3, 4, 9, 10, 11, 12]) {
      const dim = daysInBsMonth(2082, m);
      const last = bsToAd(2082, m, dim);
      const p = periodOf(last, '15');
      expect(p.half).toBe(2);
      expect(p.endDay).toBe(dim);
      expect(p.end).toBe(last);
      const next = periodOf(addDays(last, 1), '15');
      expect(next.half).toBe(1);
      expect(adToBs(next.start).d).toBe(1);
      expect(nextPeriod(p).key).toBe(next.key);
      expect(prevPeriod(next).key).toBe(p.key);
    }
  });

  it('a 32-day month gives a 17-day second half; Chaitra rolls into Baisakh of the next year', () => {
    const m32 = [1, 2, 3, 4].find((m) => daysInBsMonth(2081, m) === 32)!;
    expect(m32).toBeDefined();
    const p = periodOf(bsToAd(2081, m32, 20), '15');
    expect(p.endDay - p.startDay + 1).toBe(17);
    const ch = periodOf(bsToAd(2081, 12, daysInBsMonth(2081, 12)), '15');
    expect(nextPeriod(ch).key).toBe('2082-01-A');
    expect(nextPeriod(ch).start).toBe('2025-04-14');
  });

  it('monthly: the whole BS month, back to back', () => {
    const p = periodOf(bsToAd(2081, 12, 10), 'month');
    expect(p.key).toBe('2081-12-M');
    expect(p.start).toBe(bsToAd(2081, 12, 1));
    expect(addDays(p.end, 1)).toBe('2025-04-14');
    expect(nextPeriod(p).key).toBe('2082-01-M');
    expect(prevPeriod(nextPeriod(p)).key).toBe(p.key);
  });

  it('every day of a year belongs to exactly one 15-day period, in order', () => {
    let p = periodOf(bsToAd(2082, 1, 1), '15');
    let d = bsToAd(2082, 1, 1);
    for (let i = 0; i < 24; i++) {
      expect(p.start).toBe(d);
      d = addDays(p.end, 1);
      p = nextPeriod(p);
    }
    expect(adToBs(d)).toEqual({ y: 2083, m: 1, d: 1 });
  });
});
