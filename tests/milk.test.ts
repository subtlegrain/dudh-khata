import { describe, expect, it } from 'vitest';
import { looksTooBig, autoShift, indexEntries, lastSameShift, rangeTotals, slotStatus, stepDown, stepUp } from '../src/core/milk';
import type { Entry } from '../src/core/types';

const e = (date: string, shift: 'am' | 'pm', ml: number): Entry => ({ date, shift, ml, updatedAt: 0 });

describe('milk log', () => {
  it('picks the card from the clock', () => {
    expect(autoShift(new Date(2025, 0, 1, 5, 30))).toBe('am');
    expect(autoShift(new Date(2025, 0, 1, 13, 59))).toBe('am');
    expect(autoShift(new Date(2025, 0, 1, 14, 0))).toBe('pm');
    expect(autoShift(new Date(2025, 0, 1, 19, 0))).toBe('pm');
  });
  it('steps by half a litre and snaps typed values', () => {
    expect(stepUp(0)).toBe(500);
    expect(stepUp(6000)).toBe(6500);
    expect(stepUp(6300)).toBe(6500);
    expect(stepDown(6300)).toBe(6000);
    expect(stepDown(6500)).toBe(6000);
    expect(stepDown(0)).toBe(0);
  });
  it('steps by 0.1 L too, clamped to 0..100 L', () => {
    expect(stepUp(6500, 100)).toBe(6600);
    expect(stepUp(6550, 100)).toBe(6600);
    expect(stepDown(6550, 100)).toBe(6500);
    expect(stepDown(50, 100)).toBe(0);
    expect(stepUp(100_000, 100)).toBe(100_000);
  });
  it('flags a value over twice the last same-shift milking', () => {
    expect(looksTooBig(65000, 6500)).toBe(true);
    expect(looksTooBig(13000, 6500)).toBe(false);
    expect(looksTooBig(13500, 6500)).toBe(true);
    expect(looksTooBig(65000, undefined)).toBe(false);
    expect(looksTooBig(5000, 0)).toBe(false);
  });
  it('prefills from the last same-shift milking', () => {
    const list = [e('2025-01-01', 'am', 6000), e('2025-01-02', 'am', 6500), e('2025-01-02', 'pm', 5000)];
    expect(lastSameShift(list, '2025-01-03', 'am')?.ml).toBe(6500);
    expect(lastSameShift(list, '2025-01-02', 'am')?.ml).toBe(6000);
    expect(lastSameShift(list, '2025-01-01', 'pm')).toBeUndefined();
  });
  it('marks missed slots only after the first entry and only in the past', () => {
    const list = [e('2025-01-02', 'am', 6000), e('2025-01-03', 'pm', 0)];
    const idx = indexEntries(list);
    const st = (d: string, s: 'am' | 'pm', now: 'am' | 'pm' = 'am') => slotStatus(idx, d, s, '2025-01-04', now, '2025-01-02');
    expect(st('2025-01-01', 'am')).toBe('open');
    expect(st('2025-01-02', 'am')).toBe('done');
    expect(st('2025-01-02', 'pm')).toBe('missed');
    expect(st('2025-01-03', 'pm')).toBe('zero');
    expect(st('2025-01-04', 'am', 'am')).toBe('open');
    expect(st('2025-01-04', 'am', 'pm')).toBe('missed');
    expect(st('2025-01-04', 'pm', 'pm')).toBe('open');
    expect(st('2025-01-05', 'am')).toBe('open');
  });
  it('totals a date range', () => {
    const list = [e('2025-01-02', 'am', 6000), e('2025-01-02', 'pm', 5500), e('2025-01-03', 'pm', 0)];
    expect(rangeTotals(list, '2025-01-01', '2025-01-05', '2025-01-04', 'am')).toEqual({ ml: 11500, milkings: 2, missed: 1 });
  });
});
