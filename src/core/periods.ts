// Payment periods follow the BS calendar, as Nepali dairy co-ops do:
// "15" = 1–15 and 16–end of each BS month (the second half is 14–17 days long);
// "month" = the whole BS month.
import { adToBs, bsToAd, daysInBsMonth, nextBsMonth, prevBsMonth } from './bs';
import type { PeriodType } from './types';

export interface Period {
  key: string; // "2082-04-A" | "2082-04-B" | "2082-04-M"
  type: PeriodType;
  y: number;
  m: number;
  half: 0 | 1 | 2; // 0 = whole month
  startDay: number;
  endDay: number;
  start: string; // AD ISO, inclusive
  end: string; // AD ISO, inclusive
}

function make(y: number, m: number, type: PeriodType, half: 0 | 1 | 2): Period {
  const dim = daysInBsMonth(y, m);
  const startDay = half === 2 ? 16 : 1;
  const endDay = half === 1 ? 15 : dim;
  const suffix = half === 0 ? 'M' : half === 1 ? 'A' : 'B';
  return {
    key: `${y}-${String(m).padStart(2, '0')}-${suffix}`,
    type, y, m, half, startDay, endDay,
    start: bsToAd(y, m, startDay),
    end: bsToAd(y, m, endDay),
  };
}

export function periodOf(iso: string, type: PeriodType): Period {
  const b = adToBs(iso);
  if (type === 'month') return make(b.y, b.m, type, 0);
  return make(b.y, b.m, type, b.d <= 15 ? 1 : 2);
}

export function nextPeriod(p: Period): Period {
  if (p.half === 1) return make(p.y, p.m, p.type, 2);
  const n = nextBsMonth(p.y, p.m);
  return make(n.y, n.m, p.type, p.half === 0 ? 0 : 1);
}

export function prevPeriod(p: Period): Period {
  if (p.half === 2) return make(p.y, p.m, p.type, 1);
  const n = prevBsMonth(p.y, p.m);
  return make(n.y, n.m, p.type, p.half === 0 ? 0 : 2);
}

export function inPeriod(iso: string, p: Period): boolean {
  return iso >= p.start && iso <= p.end;
}
