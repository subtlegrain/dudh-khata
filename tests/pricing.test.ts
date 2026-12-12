import { describe, expect, it } from 'vitest';
import { bsToAd } from '../src/core/bs';
import { periodOf } from '../src/core/periods';
import { entryAmount, pricePerLitre, rateFor } from '../src/core/pricing';
import { rateSpans, summarize } from '../src/core/summary';
import { emptyData, type Entry, type Rate } from '../src/core/types';

const flat = (id: string, from: string, rupees: number): Rate => ({ id, from, mode: 'flat', perLitre: rupees * 100, fatRate: 0, snfRate: 0 });
const e = (date: string, shift: 'am' | 'pm', ml: number, fat?: number, snf?: number): Entry => ({ date, shift, ml, fat, snf, updatedAt: 0 });

describe('pricing', () => {
  it('flat per litre: 6.5 L at Rs 80 = Rs 520', () => {
    const r = [flat('a', '2025-01-01', 80)];
    expect(entryAmount(e('2025-01-05', 'am', 6500), r)).toBe(52000);
  });

  it('flat rounds to the paisa: 6.3 L at Rs 82.50 = Rs 519.75', () => {
    const r: Rate[] = [{ id: 'a', from: '2025-01-01', mode: 'flat', perLitre: 8250, fatRate: 0, snfRate: 0 }];
    expect(entryAmount(e('2025-01-05', 'am', 6300), r)).toBe(51975);
  });

  it('fat/SNF: (6.5% × Rs 9.50) + (8.5% × Rs 3.00) per litre', () => {
    const r: Rate = { id: 'f', from: '2025-01-01', mode: 'fatsnf', perLitre: 0, fatRate: 950, snfRate: 300 };
    // 6.5×9.50 = 61.75, 8.5×3.00 = 25.50 → Rs 87.25 per litre
    expect(pricePerLitre({ fat: 65, snf: 85 }, r)).toBe(8725);
    // 6 L → Rs 523.50
    expect(entryAmount(e('2025-01-02', 'pm', 6000, 65, 85), [r])).toBe(52350);
  });

  it('fat/SNF without slip values cannot be priced', () => {
    const r: Rate = { id: 'f', from: '2025-01-01', mode: 'fatsnf', perLitre: 0, fatRate: 950, snfRate: 300 };
    expect(entryAmount(e('2025-01-02', 'pm', 6000), [r])).toBeNull();
    expect(entryAmount(e('2025-01-02', 'pm', 0), [r])).toBe(0);
  });

  it('no rate before its start date', () => {
    const r = [flat('a', '2025-01-10', 80)];
    expect(rateFor('2025-01-09', r)).toBeUndefined();
    expect(entryAmount(e('2025-01-09', 'am', 5000), r)).toBeNull();
  });

  it('a rate change mid-period applies only from its date onward', () => {
    // 2082 Shrawan 1–15; rate Rs 80 from before, Rs 85 from Shrawan 8.
    const p = periodOf(bsToAd(2082, 4, 3), '15');
    const d = (day: number) => bsToAd(2082, 4, day);
    const data = emptyData();
    data.rates = [flat('old', bsToAd(2082, 1, 1), 80), flat('new', d(8), 85)];
    for (let day = 1; day <= 15; day++) data.entries.push(e(d(day), 'am', 5000), e(d(day), 'pm', 4000));
    const s = summarize(data, p, d(15), 'pm');
    // 7 days × 9 L × 80 + 8 days × 9 L × 85
    expect(s.expected).toBe((7 * 9 * 80 + 8 * 9 * 85) * 100);
    expect(s.ml).toBe(15 * 9000);
    expect(s.unpriced).toBe(0);
    const spans = rateSpans(p, data.rates);
    expect(spans.map((x) => [x.rate.id, x.start, x.end])).toEqual([['old', d(1), d(7)], ['new', d(8), d(15)]]);
    // Editing an earlier day keeps the old rate.
    expect(entryAmount(e(d(7), 'am', 1000), data.rates)).toBe(8000);
  });

  it('reconciles expected vs paid and nets out feed', () => {
    const p = periodOf(bsToAd(2082, 4, 3), '15');
    const data = emptyData();
    data.rates = [flat('a', p.start, 80)];
    data.entries = [e(p.start, 'am', 10000)];
    data.payments = [{ period: p.key, paisa: 70000, updatedAt: 0 }];
    data.feeds = [{ id: 'x', date: p.start, paisa: 20000, note: '' }, { id: 'y', date: p.end, paisa: 5000, note: '' }];
    const s = summarize(data, p, p.end, 'pm');
    expect(s.expected).toBe(80000);
    expect(s.paid).toBe(70000);
    expect(s.diff).toBe(-10000);
    expect(s.feed).toBe(25000);
    expect(s.net).toBe(45000);
    expect(s.netFromPaid).toBe(true);
  });
});
