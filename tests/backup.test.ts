import { describe, expect, it } from 'vitest';
import { fitsQr, fromCode, fromFile, toCode, toFile } from '../src/core/backup';
import { addDays } from '../src/core/bs';
import { emptyData, type Data } from '../src/core/types';

function sample(days: number): Data {
  const d = emptyData();
  d.settings = { periodType: 'month', fatSnf: true };
  d.rates = [{ id: 'r1', from: '2025-01-01', mode: 'fatsnf', perLitre: 0, fatRate: 950, snfRate: 300 }];
  for (let i = 0; i < days; i++) {
    const date = addDays('2025-01-01', i);
    d.entries.push({ date, shift: 'am', ml: 6500, fat: 65, snf: 85, updatedAt: 1 }, { date, shift: 'pm', ml: 5000, fat: null, snf: null, updatedAt: 1 });
  }
  d.payments = [{ period: '2081-09-M', paisa: 1842000, updatedAt: 1 }];
  d.feeds = [{ id: 'f1', date: '2025-01-03', paisa: 420000, note: 'दाना १ बोरा' }];
  return d;
}

describe('backup', () => {
  it('file round-trips', () => {
    const d = sample(10);
    expect(fromFile(toFile(d))).toEqual(d);
  });
  it('code round-trips (timestamps aside)', () => {
    const d = sample(10);
    const back = fromCode(toCode(d));
    expect(back.entries.map(({ updatedAt: _u, ...e }) => e)).toEqual(d.entries.map(({ updatedAt: _u, ...e }) => e));
    expect(back.rates).toEqual(d.rates);
    expect(back.feeds).toEqual(d.feeds);
    expect(back.settings).toEqual(d.settings);
    expect(back.payments.map((p) => [p.period, p.paisa])).toEqual([['2081-09-M', 1842000]]);
  });
  it('rejects junk', () => {
    expect(() => fromFile('{"app":"other"}')).toThrow();
    expect(() => fromFile('not json')).toThrow();
    expect(() => fromCode('zzzz')).toThrow();
    const bad = sample(1);
    (bad.entries[0] as unknown as { ml: number }).ml = -5;
    expect(() => fromFile(toFile(bad))).toThrow();
  });
  it('QR only for small khatas', () => {
    expect(fitsQr(toCode(sample(5)))).toBe(true);
    expect(fitsQr(toCode(sample(400)))).toBe(false);
  });
});
