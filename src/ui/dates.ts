import { adToBs, weekday } from '../core/bs';
import { digits, type Lang } from '../core/format';
import { monthName, weekdayName } from '../i18n/t';

/** "मङ्सिर २६, शुक्रबार" / "Mangsir 26, Fri" */
export function dayLabel(iso: string, lang: Lang): string {
  const b = adToBs(iso);
  const w = weekdayName(lang, weekday(iso)) + (lang === 'ne' ? 'बार' : '');
  return `${monthName(lang, b.m)} ${digits(b.d, lang)}, ${w}`;
}

/** "मङ्सिर २०८२" */
export function monthLabel(y: number, m: number, lang: Lang): string {
  return `${monthName(lang, m)} ${digits(y, lang)}`;
}

/** "२०८२ मङ्सिर २६" */
export function fullBs(iso: string, lang: Lang): string {
  const b = adToBs(iso);
  return lang === 'ne' ? `${digits(b.y, lang)} ${monthName(lang, b.m)} ${digits(b.d, lang)}` : `${b.d} ${monthName(lang, b.m)} ${b.y}`;
}

import type { Period } from '../core/periods';

/** "मङ्सिर १६–३०, २०८३" or "मङ्सिर २०८३" */
export function periodLabel(p: Period, lang: Lang): string {
  if (p.half === 0) return monthLabel(p.y, p.m, lang);
  return `${monthName(lang, p.m)} ${digits(p.startDay, lang)}–${digits(p.endDay, lang)}, ${digits(p.y, lang)}`;
}
