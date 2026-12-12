import { describe, expect, it } from 'vitest';
import { bsToAd } from '../src/core/bs';
import { periodOf } from '../src/core/periods';
import { shareText } from '../src/core/shareText';
import { dayRows, diffKind, summarize } from '../src/core/summary';
import { emptyData, type Entry } from '../src/core/types';
import { translate } from '../src/i18n/t';

const e = (date: string, shift: 'am' | 'pm', ml: number, fat?: number, snf?: number): Entry => ({ date, shift, ml, fat, snf, updatedAt: 0 });
const d = (day: number) => bsToAd(2082, 4, day);

function card() {
  const data = emptyData();
  data.rates = [{ id: 'r', from: d(1), mode: 'flat', perLitre: 8000, fatRate: 0, snfRate: 0 }, { id: 'r2', from: d(3), mode: 'flat', perLitre: 8500, fatRate: 0, snfRate: 0 }];
  data.entries = [e(d(1), 'am', 6500), e(d(1), 'pm', 5000), e(d(2), 'am', 6000), e(d(3), 'am', 0), e(d(3), 'pm', 5500)];
  return data;
}

describe('day-by-day table (mirrors the co-op card)', () => {
  it('one row per BS day of the period up to today', () => {
    const p = periodOf(d(1), '15');
    const rows = dayRows(card(), p, d(4), 'am');
    expect(rows.map((r) => r.bsDay)).toEqual([1, 2, 3, 4]);
    expect(rows[0]).toMatchObject({ date: d(1), am: 6500, pm: 5000, paisa: 6500 * 80 / 10 + 5000 * 80 / 10, amMissed: false, pmMissed: false });
    expect(rows[1]).toMatchObject({ am: 6000, pm: null, pmMissed: true, paisa: 48000 });
    // Rate change on day 3 applies to day 3; a 0 L milking is recorded, not missed.
    expect(rows[2]).toMatchObject({ am: 0, pm: 5500, amMissed: false, paisa: 5500 * 85 / 10 });
    // Today morning, before 2 pm: open, not missed.
    expect(rows[3]).toMatchObject({ am: null, pm: null, amMissed: false, pmMissed: false, paisa: null });
  });

  it('rows sum to the period total', () => {
    const data = card();
    const p = periodOf(d(1), '15');
    const rows = dayRows(data, p, p.end, 'pm');
    expect(rows).toHaveLength(15);
    const sum = rows.reduce((s, r) => s + (r.paisa ?? 0), 0);
    expect(sum).toBe(summarize(data, p, p.end, 'pm').expected);
  });

  it('second half starts at day 16 and stops at the month end', () => {
    const p = periodOf(d(20), '15');
    const rows = dayRows(emptyData(), p, bsToAd(2082, 5, 3), 'am');
    expect(rows[0].bsDay).toBe(16);
    expect(rows[rows.length - 1].bsDay).toBe(p.endDay);
  });

  it('marks unpriced fat/SNF milkings', () => {
    const data = emptyData();
    data.rates = [{ id: 'f', from: d(1), mode: 'fatsnf', perLitre: 0, fatRate: 950, snfRate: 300 }];
    data.entries = [e(d(1), 'am', 6000)];
    const [r] = dayRows(data, periodOf(d(1), '15'), d(1), 'pm');
    expect(r).toMatchObject({ paisa: null, unpriced: true });
  });

  it('share text carries the table', () => {
    const data = card();
    const p = periodOf(d(1), '15');
    const rows = dayRows(data, p, d(3), 'pm');
    const txt = shareText(summarize(data, p, d(3), 'pm'), 'साउन १–१५', [], 'ne', (k, v) => translate('ne', k, v), rows);
    expect(txt).toContain('गते | बिहान | बेलुका | रु');
    expect(txt).toContain('१ | ६.५ | ५ | ९२०');
    expect(txt).toContain('२ | ६ | ✗ | ४८०');
  });
});

describe('difference tolerance', () => {
  it('under one rupee is a match', () => {
    expect(diffKind(0)).toBe('match');
    expect(diffKind(-99)).toBe('match');
    expect(diffKind(99)).toBe('match');
    expect(diffKind(-100)).toBe('short');
    expect(diffKind(100)).toBe('over');
  });
});
