import { formatInt, formatLitres, formatMoney, type Lang } from './format';
import { diffKind, type DayRow, type PeriodSummary } from './summary';
import type { Key } from '../i18n/strings';

type T = (k: Key, v?: Record<string, string | number>) => string;

/** Plain text that reads well when pasted into Viber or WhatsApp. */
export function shareText(s: PeriodSummary, periodLabel: string, rateText: string[], lang: Lang, t: T, rows?: DayRow[]): string {
  const m = (p: number) => formatMoney(p, lang);
  const lines = [
    t('shareHeader', { period: periodLabel }),
    t('shareMilk', { litres: formatLitres(s.ml, lang), n: formatInt(s.milkings, lang) }),
  ];
  if (s.missed > 0) lines.push(t('shareMissed', { n: formatInt(s.missed, lang) }));
  if (rateText.length) lines.push(t('shareRates', { text: rateText.join('; ') }));
  lines.push('', t('shareOwes', { amt: m(s.expected) }));
  if (s.paid != null && s.diff != null) {
    lines.push(t('sharePaid', { amt: m(s.paid) }));
    const amt = formatMoney(Math.abs(s.diff), lang, false);
    const k = diffKind(s.diff);
    const diff = k === 'match' ? t('diffMatch') : k === 'short' ? t('diffShort', { amt }) : t('diffOver', { amt });
    lines.push(t('shareDiff', { text: diff }));
  }
  if (s.feed > 0) {
    lines.push('', t('shareFeed', { amt: m(s.feed) }), t('shareNet', { amt: m(s.net) }));
  }
  if (rows?.length) {
    lines.push('', `${t('colDay')} | ${t('am')} | ${t('pm')} | ${t('colRs')}`);
    const cell = (ml: number | null, missed: boolean) => (ml == null ? (missed ? '✗' : '-') : formatLitres(ml, lang));
    for (const r of rows) {
      lines.push(`${formatInt(r.bsDay, lang)} | ${cell(r.am, r.amMissed)} | ${cell(r.pm, r.pmMissed)} | ${r.paisa == null ? '-' : formatMoney(r.paisa, lang, false)}`);
    }
  }
  lines.push('', `- ${t('shareFooter')}`);
  return lines.join('\n');
}
