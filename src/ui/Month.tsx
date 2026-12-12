import { useState } from 'preact/hooks';
import { adToBs, bsToAd, daysInBsMonth, nextBsMonth, prevBsMonth, weekday } from '../core/bs';
import { digits, formatInt, formatLitres } from '../core/format';
import { firstEntryDate, indexEntries, rangeTotals, slotStatus, type SlotStatus } from '../core/milk';
import type { Shift } from '../core/types';
import { weekdayName } from '../i18n/t';
import { useLang } from './ctx';
import { monthLabel } from './dates';
import { IconLeft, IconRight } from './icons';
import { useData } from './store';

interface Props { today: string; nowShift: Shift; openDay: (iso: string) => void }

export function Month({ today, nowShift, openDay }: Props) {
  const { t, lang } = useLang();
  const { data } = useData();
  const tb = adToBs(today);
  const [ym, setYm] = useState({ y: tb.y, m: tb.m });
  const n = daysInBsMonth(ym.y, ym.m);
  const start = bsToAd(ym.y, ym.m, 1);
  const end = bsToAd(ym.y, ym.m, n);
  const lead = weekday(start);
  const idx = indexEntries(data.entries);
  const first = firstEntryDate(data.entries);
  const tot = rangeTotals(data.entries, start, end, today, nowShift);
  const isCurrent = ym.y === tb.y && ym.m === tb.m;

  const mark = (st: SlotStatus, s: Shift) => <i class={`dot ${st} ${s}`} />;
  const statusWord = (st: SlotStatus) => (st === 'done' ? t('legendDone') : st === 'missed' ? t('legendMissed') : st === 'zero' ? t('legendNone') : '');

  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(<span class="cell blank" aria-hidden="true" />);
  for (let d = 1; d <= n; d++) {
    const iso = bsToAd(ym.y, ym.m, d);
    const am = slotStatus(idx, iso, 'am', today, nowShift, first);
    const pm = slotStatus(idx, iso, 'pm', today, nowShift, first);
    const future = iso > today;
    const label = `${digits(d, lang)}: ${t('am')} ${statusWord(am)}, ${t('pm')} ${statusWord(pm)}`;
    cells.push(
      <button class={`cell${iso === today ? ' today' : ''}${am === 'missed' || pm === 'missed' ? ' hasmiss' : ''}`}
        disabled={future} aria-label={label} onClick={() => openDay(iso)} data-day={d}>
        <span class="num">{digits(d, lang)}</span>
        <span class="dots">{mark(am, 'am')}{mark(pm, 'pm')}</span>
      </button>,
    );
  }

  return (
    <>
      <div class="daybar">
        <button class="iconbtn" aria-label={t('prevMonth')} onClick={() => setYm(prevBsMonth(ym.y, ym.m))}><IconLeft /></button>
        <div class="daytitle"><strong>{monthLabel(ym.y, ym.m, lang)}</strong></div>
        <button class="iconbtn" aria-label={t('nextMonth')} disabled={isCurrent} onClick={() => setYm(nextBsMonth(ym.y, ym.m))}><IconRight /></button>
      </div>

      <div class="card">
        <div class="grid" role="group" aria-label={monthLabel(ym.y, ym.m, lang)}>
          {Array.from({ length: 7 }, (_, w) => <span class="wd" aria-hidden="true">{weekdayName(lang, w)}</span>)}
          {cells}
        </div>
        <div class="legend small">
          <span><i class="dot done am" />{t('legendDone')}</span>
          <span><i class="dot missed am" />{t('legendMissed')}</span>
          <span><i class="dot zero am" />{t('legendNone')}</span>
        </div>
        <p class="muted small">{t('tapDayHint')}</p>
      </div>

      <div class="card stats">
        <div><span class="muted small">{t('monthTotal')}</span><strong>{formatLitres(tot.ml, lang)} {t('litre')}</strong><span class="small">{t('milkings', { n: formatInt(tot.milkings, lang) })}</span></div>
        <div class={tot.missed ? 'bad' : ''}><span class="muted small">{t('missedThisMonth')}</span><strong>{formatInt(tot.missed, lang)}</strong></div>
      </div>
    </>
  );
}
