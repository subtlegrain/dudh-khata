import { dicts, type Key } from './strings';
import type { Lang } from '../core/format';

export type { Key };

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s: string = dicts[lang][key] ?? dicts.ne[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function monthName(lang: Lang, m: number): string {
  return translate(lang, 'months').split(',')[m - 1];
}

export function weekdayName(lang: Lang, w: number): string {
  return translate(lang, 'weekdays').split(',')[w];
}
