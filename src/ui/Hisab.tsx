import { useEffect, useState } from 'preact/hooks';
import { digits, formatInt, formatLitres, formatMoney, rupeesToPaisa, toLatinDigits } from '../core/format';
import { nextPeriod, periodOf, prevPeriod, type Period } from '../core/periods';
import { summarize } from '../core/summary';
import type { Shift } from '../core/types';
import { useLang } from './ctx';
import { fullBs, periodLabel } from './dates';
import { IconCheck, IconLeft, IconRight, IconSack, IconTrash } from './icons';
import { rateLine } from './rateText';
import { removeFeed, saveFeed, savePayment, uid, useData } from './store';
import { toast } from './Toast';
import type { ComponentChildren } from 'preact';

interface Props {
  today: string;
  nowShift: Shift;
  goRates: () => void;
  shareSlot?: (p: Period) => ComponentChildren;
}

export function DiffBadge({ diff }: { diff: number }) {
  const { t, lang } = useLang();
  const amt = formatMoney(Math.abs(diff), lang, false);
  if (diff === 0) return <p class="diff ok" data-diff="0">{t('diffMatch')} <IconCheck /></p>;
  return diff < 0
    ? <p class="diff short" data-diff={diff}>{t('diffShort', { amt })}</p>
    : <p class="diff over" data-diff={diff}>{t('diffOver', { amt })}</p>;
}

export function Hisab({ today, nowShift, goRates, shareSlot }: Props) {
  const { t, lang } = useLang();
  const { data } = useData();
  const [p, setP] = useState(() => periodOf(today, data.settings.periodType));
  useEffect(() => { setP(periodOf(today, data.settings.periodType)); }, [data.settings.periodType]);
  const s = summarize(data, p, today, nowShift);
  const [paid, setPaid] = useState('');
  const [feedAmt, setFeedAmt] = useState('');
  const [feedNote, setFeedNote] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { setPaid(s.paid != null ? String(s.paid / 100) : ''); setErr(''); }, [p.key, s.paid]);

  const feeds = data.feeds.filter((f) => f.date >= p.start && f.date <= p.end).sort((a, b) => (a.date < b.date ? -1 : 1));
  const feedDate = today >= p.start && today <= p.end ? today : p.end;
  const canNext = nextPeriod(p).start <= today;

  const onPaid = (e: Event) => {
    e.preventDefault();
    const v = rupeesToPaisa(paid);
    if (!(v >= 0)) { setErr(t('invalidRate')); return; }
    savePayment({ period: p.key, paisa: v, updatedAt: Date.now() });
    toast(t('saved'));
  };
  const onFeed = (e: Event) => {
    e.preventDefault();
    const v = rupeesToPaisa(feedAmt);
    if (!(v > 0)) { setErr(t('invalidRate')); return; }
    saveFeed({ id: uid(), date: feedDate, paisa: v, note: feedNote.trim() });
    setFeedAmt(''); setFeedNote(''); setErr('');
    toast(t('saved'));
  };

  return (
    <>
      <div class="daybar">
        <button class="iconbtn" aria-label={t('prevPeriod')} onClick={() => setP(prevPeriod(p))}><IconLeft /></button>
        <div class="daytitle"><span class="muted small">{t('hisabTitle')}</span><strong data-period={p.key}>{periodLabel(p, lang)}</strong></div>
        <button class="iconbtn" aria-label={t('nextPeriod')} disabled={!canNext} onClick={() => setP(nextPeriod(p))}><IconRight /></button>
      </div>

      <section class="card owe" aria-label={t('dairyOwes')}>
        <span class="owe-label">{t('dairyOwes')}</span>
        <strong class="owe-amt" data-expected={s.expected}>{formatMoney(s.expected, lang)}</strong>
        <div class="owe-row">
          <span>{t('totalMilk')}: <b>{formatLitres(s.ml, lang)} {t('litre')}</b></span>
          <span>{t('milkings', { n: formatInt(s.milkings, lang) })}</span>
        </div>
        {s.missed > 0 && <p class="miss">{t('missedN', { n: formatInt(s.missed, lang) })}</p>}
        {s.paid != null && (
          <>
            <div class="paidline"><span>{t('dairyPaid')}</span><strong>{formatMoney(s.paid, lang)}</strong></div>
            <DiffBadge diff={s.diff!} />
          </>
        )}
      </section>

      {data.rates.length === 0 && (
        <div class="hint row"><span>{t('noRateHint')}</span><button class="btn primary" onClick={goRates}>{t('setRateNow')}</button></div>
      )}
      {s.unpriced > 0 && data.rates.length > 0 && <p class="warn">{t('unpriced', { n: formatInt(s.unpriced, lang) })}</p>}

      <form class="card" onSubmit={onPaid}>
        <label class="field">{t('paidInputLabel')}
          <input inputMode="decimal" name="paid" value={digits(paid, lang)} onInput={(e) => setPaid(toLatinDigits((e.currentTarget as HTMLInputElement).value))} />
        </label>
        {s.paid == null && <p class="muted small">{t('notPaidYet')}</p>}
        <button class="btn primary block" type="submit" data-save-paid><IconCheck />{t('savePaid')}</button>
      </form>

      {shareSlot?.(p)}

      {s.rateSpans.length > 0 && (
        <div class="card">
          <h2>{t('ratesUsed')}</h2>
          <ul class="list">
            {s.rateSpans.map((r) => (
              <li><div><strong>{rateLine(r.rate, lang, t)}</strong><span class="muted small">{fullBs(r.start, lang)} – {fullBs(r.end, lang)}</span></div></li>
            ))}
          </ul>
        </div>
      )}

      <div class="card">
        <h2 class="iconhead"><IconSack />{t('feedTitle')}</h2>
        {feeds.length === 0 ? <p class="muted">{t('feedNone')}</p> : (
          <ul class="list">
            {feeds.map((f) => (
              <li>
                <div><strong>{formatMoney(f.paisa, lang)}</strong><span class="muted small">{fullBs(f.date, lang)}{f.note && ` · ${f.note}`}</span></div>
                <button class="iconbtn" aria-label={`${t('remove')}: ${formatMoney(f.paisa, lang)}`} onClick={() => removeFeed(f.id)}><IconTrash /></button>
              </li>
            ))}
          </ul>
        )}
        <form class="feedform" onSubmit={onFeed}>
          <div class="row">
            <label class="field">{t('feedAmount')}
              <input inputMode="decimal" name="feed" value={digits(feedAmt, lang)} onInput={(e) => setFeedAmt(toLatinDigits((e.currentTarget as HTMLInputElement).value))} />
            </label>
          </div>
          <label class="field">{t('feedNote')}
            <input name="feednote" value={feedNote} maxLength={60} onInput={(e) => setFeedNote((e.currentTarget as HTMLInputElement).value)} />
          </label>
          <button class="btn block" type="submit"><IconSack />{t('feedAdd')}</button>
        </form>
        {err && <p class="err" role="alert">{err}</p>}
      </div>

      <div class="card net">
        <div class="paidline"><span>{t('feedTotal')}</span><strong>{formatMoney(s.feed, lang)}</strong></div>
        <div class="paidline big"><span>{t('netIncome')}</span><strong data-net={s.net}>{formatMoney(s.net, lang)}</strong></div>
        <p class="muted small">{t(s.netFromPaid ? 'netBasisPaid' : 'netBasisExpected')}</p>
      </div>
    </>
  );
}

/** Compact period card for the Today screen. */
export function PeriodMini({ today, nowShift, onOpen }: { today: string; nowShift: Shift; onOpen: () => void }) {
  const { t, lang } = useLang();
  const { data } = useData();
  const p = periodOf(today, data.settings.periodType);
  const s = summarize(data, p, today, nowShift);
  return (
    <button class="card mini" onClick={onOpen} data-mini>
      <span class="muted small">{t('thisPeriod')} · {periodLabel(p, lang)}</span>
      <span class="mini-row">
        <strong>{formatLitres(s.ml, lang)} {t('litre')}</strong>
        {data.rates.length > 0 ? <strong class="mini-amt">{formatMoney(s.expected, lang)}</strong> : <span class="muted small">{t('noRateHint')}</span>}
      </span>
      {s.missed > 0 && <span class="miss small">{t('missedN', { n: formatInt(s.missed, lang) })}</span>}
    </button>
  );
}
