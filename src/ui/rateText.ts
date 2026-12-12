import { formatMoney, type Lang } from '../core/format';
import type { Rate } from '../core/types';
import type { LangCtx } from './ctx';

export function rateLine(r: Rate, lang: Lang, t: LangCtx['t']): string {
  return r.mode === 'flat'
    ? t('rateFlatLine', { rate: formatMoney(r.perLitre, lang, false) })
    : t('rateFatLine', { fat: formatMoney(r.fatRate, lang, false), snf: formatMoney(r.snfRate, lang, false) });
}
