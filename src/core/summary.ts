import { addDays } from './bs';
import { rangeTotals } from './milk';
import { inPeriod, type Period } from './periods';
import { entryAmount, rateFor, sortRates } from './pricing';
import type { Data, Rate, Shift } from './types';

export interface RateSpan { rate: Rate; start: string; end: string }

export interface PeriodSummary {
  ml: number;
  milkings: number;
  missed: number;
  expected: number; // paisa the dairy should pay for priced milkings
  unpriced: number; // milkings with milk that could not be priced
  rateSpans: RateSpan[];
  paid: number | null;
  diff: number | null; // paid − expected (negative = dairy paid less)
  feed: number;
  net: number; // (paid ?? expected) − feed
  netFromPaid: boolean;
}

/** Which rate applied over which days of the period (only days the rate actually covers). */
export function rateSpans(p: Period, rates: Rate[]): RateSpan[] {
  const spans: RateSpan[] = [];
  const sorted = sortRates(rates);
  const first = rateFor(p.start, sorted);
  const starts = sorted.filter((r) => r.from > p.start && r.from <= p.end);
  const chain = first ? [first, ...starts] : starts;
  chain.forEach((r, i) => {
    const start = r.from > p.start ? r.from : p.start;
    const end = i + 1 < chain.length ? addDays(chain[i + 1].from, -1) : p.end;
    spans.push({ rate: r, start, end });
  });
  return spans;
}

export function summarize(data: Data, p: Period, today: string, nowShift: Shift): PeriodSummary {
  const entries = data.entries.filter((e) => inPeriod(e.date, p));
  const tot = rangeTotals(data.entries, p.start, p.end, today, nowShift);
  let expected = 0, unpriced = 0;
  for (const e of entries) {
    const a = entryAmount(e, data.rates);
    if (a == null) unpriced++;
    else expected += a;
  }
  const pay = data.payments.find((x) => x.period === p.key);
  const paid = pay ? pay.paisa : null;
  const feed = data.feeds.filter((f) => inPeriod(f.date, p)).reduce((s, f) => s + f.paisa, 0);
  const base = paid ?? expected;
  return {
    ml: tot.ml, milkings: tot.milkings, missed: tot.missed,
    expected, unpriced, rateSpans: rateSpans(p, data.rates),
    paid, diff: paid == null ? null : paid - expected,
    feed, net: base - feed, netFromPaid: paid != null,
  };
}
