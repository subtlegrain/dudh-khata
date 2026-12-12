import { addDays } from './bs';
import type { Entry, Shift } from './types';

export const STEP_ML = 500;
export const MAX_ML = 100_000; // 100 L per milking is far beyond three buffalo; guards typos

export const entryKey = (date: string, shift: Shift) => `${date}|${shift}`;

/** Morning card before 2 pm, evening card after. */
export function autoShift(now: Date): Shift {
  return now.getHours() < 14 ? 'am' : 'pm';
}

/** + goes to the next 0.5 L mark, − to the previous one (6.3 → 6.5 / 6.0). */
export function stepUp(ml: number, step = STEP_ML): number {
  return Math.min(MAX_ML, Math.max(0, Math.floor(ml / step) * step + step));
}
export function stepDown(ml: number, step = STEP_ML): number {
  return Math.max(0, Math.min(MAX_ML, Math.ceil(ml / step) * step - step));
}

/** A value over twice the last same-shift milking is probably a typo (65 for 6.5). */
export function looksTooBig(ml: number, prevMl: number | undefined): boolean {
  return prevMl != null && prevMl > 0 && ml > 2 * prevMl;
}

export function indexEntries(entries: Entry[]): Map<string, Entry> {
  const m = new Map<string, Entry>();
  for (const e of entries) m.set(entryKey(e.date, e.shift), e);
  return m;
}

/** The most recent same-shift milking before `date`, used to prefill the card. */
export function lastSameShift(entries: Entry[], date: string, shift: Shift): Entry | undefined {
  let best: Entry | undefined;
  for (const e of entries) {
    if (e.shift !== shift || e.date >= date) continue;
    if (!best || e.date > best.date) best = e;
  }
  return best;
}

export function firstEntryDate(entries: Entry[]): string | undefined {
  let min: string | undefined;
  for (const e of entries) if (!min || e.date < min) min = e.date;
  return min;
}

export type SlotStatus = 'done' | 'zero' | 'missed' | 'open';

/**
 * Status of one milking slot. A slot is "missed" only if it is in the past, after the
 * farmer's first ever entry, and has no record. Today's morning counts as missed once
 * the evening card is active; today's evening is never missed yet.
 */
export function slotStatus(
  idx: Map<string, Entry>, date: string, shift: Shift, today: string, nowShift: Shift, first: string | undefined,
): SlotStatus {
  const e = idx.get(entryKey(date, shift));
  if (e) return e.ml > 0 ? 'done' : 'zero';
  if (!first || date < first || date > today) return 'open';
  if (date < today) return 'missed';
  return shift === 'am' && nowShift === 'pm' ? 'missed' : 'open';
}

export interface RangeTotals {
  ml: number;
  milkings: number; // records with ml > 0
  missed: number;
}

export function rangeTotals(
  entries: Entry[], start: string, end: string, today: string, nowShift: Shift,
): RangeTotals {
  const idx = indexEntries(entries);
  const first = firstEntryDate(entries);
  let ml = 0, milkings = 0, missed = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    for (const s of ['am', 'pm'] as Shift[]) {
      const st = slotStatus(idx, d, s, today, nowShift, first);
      if (st === 'missed') missed++;
      const e = idx.get(entryKey(d, s));
      if (e && e.ml > 0) { ml += e.ml; milkings++; }
    }
  }
  return { ml, milkings, missed };
}
