import { useEffect, useState } from 'preact/hooks';
import { digits, formatInt, formatLitres, formatMoney, rupeesToPaisa, toLatinDigits } from '../core/format';
import { nextPeriod, periodOf, prevPeriod, type Period } from '../core/periods';
import { dayRows, diffKind, summarize, type DayRow } from '../core/summary';
import type { Data } from '../core/types';
import type { Shift } from '../core/types';
import { useLang } from './ctx';
import { fullBs, periodLabel } from './dates';
import { IconCheck, IconLeft, IconRight, IconSack, IconTrash } from './icons';
import { rateLine } from './rateText';
import { removeFeed, removePayment, saveFeed, savePayment, uid, useData } from './store';
import { toast } from './Toast';
import type { ComponentChildren } from 'preact';

interface Props {
  today: string;
  nowShift: Shift;
  goRates: () => void;
  goBackup: () => void;
  shareSlot?: (p: Period) => ComponentChildren;
}

export function DiffBadge({ diff }: { diff: number }) {
  const { t, lang } = useLang();
  const amt = formatMoney(Math.abs(diff), lang, false);
  const k = diffKind(diff);
  if (k === 'match') return <p class="diff ok" data-diff={diff}>{t('diffMatch')} <IconCheck /></p>;
  return k === 'short'
    ? <><p class="diff short" data-diff={diff}>{t('diffShort', { amt })}</p><p class="muted small">{t('diffHint')}</p></>
    : <p class="diff over" data-diff={diff}>{t('diffOver', { amt })}</p>;
}

/**
 * Which period to open on. Right after a period ends the farmer is waiting for that
 * payment, so open the previous period while it has milk and no payment yet.
 */
function startPeriod(data: Data, today: string): Period {
  const cur = periodOf(today, data.settings.periodType);
  const prev = prevPeriod(cur);
  const hasMilk = data.entries.some((e) => e.date >= prev.start && e.date <= prev.end);
  const paid = data.payments.some((x) => x.period === prev.key);
  return hasMilk && !paid ? prev : cur;
}

export function Hisab({ today, nowShift, goRates, goBackup, shareSlot }: Props) {
  const { t, lang } = useLang();
  const { data } = useData();
  const [p, setP] = useState(() => startPeriod(data, today));
  useEffect(() => { setP(startPeriod(data, today)); }, [data.settings.periodType]);
  const s = summarize(data, p, today, nowShift);
  const [paid, setPaid] = useState('');
  const [feedAmt, setFeedAmt] = useState('');
  const [feedNote, setFeedNote] = useState('');
  const [err, setErr] = useState('');
  const [paidErr, setPaidErr] = useState('');
  useEffect(() => { setPaid(s.paid != null ? String(s.paid / 100) : ''); setPaidErr(''); }, [p.key, s.paid]);
  const rows = dayRows(data, p, today, nowShift);
  const ongoing = today <= p.end;

  const feeds = data.feeds.filter((f) => f.date >= p.start && f.date <= p.end).sort((a, b) => (a.date < b.date ? -1 : 1));
  const feedDate = today >= p.start && today <= p.end ? today : p.end;
  const canNext = nextPeriod(p).start <= today;

  const onPaid = (e: Event) => {
    e.preventDefault();
    if (!paid.trim()) {
      if (s.paid != null) { removePayment(p.key); toast(t('deleted')); }
      return;
    }
    const v = rupeesToPaisa(paid);
    if (!(v >= 0)) { setPaidErr(t('invalidAmount')); return; }
    savePayment({ period: p.key, paisa: v, updatedAt: Date.now() });
    setPaidErr('');
    toast(t('paidSaved'), { label: t('goBackup'), run: goBackup });
  };
  const onFeed = (e: Event) => {
    e.preventDefault();
    const v = rupeesToPaisa(feedAmt);
    if (!(v > 0)) { setErr(t('invalidAmount')); return; }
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
      {s.unpriced > 0 && data.rates.length > 0 && (
        <div class="warn row"><span>{t('unpriced', { n: formatInt(s.unpriced, lang) })}</span><button class="btn primary" onClick={goRates}>{t('setRateNow')}</button></div>
      )}

      <form class="card" onSubmit={onPaid} data-paid-form>
        {ongoing && <p class="muted small">{t('periodOngoing')}</p>}
        <label class="field">{t('paidInputLabel')}
          <input inputMode="decimal" name="paid" value={digits(paid, lang)} onInput={(e) => setPaid(toLatinDigits((e.currentTarget as HTMLInputElement).value))} />
        </label>
        {s.paid == null && <p class="muted small">{t('notPaidYet')}</p>}
        {paidErr && <p class="err" role="alert">{paidErr}</p>}
        <button class="btn primary block" type="submit" data-save-paid><IconCheck />{t('savePaid')}</button>
      </form>

      {shareSlot?.(p)}

      {rows.length > 0 && <DayTable rows={rows} />}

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

/** गते | बिहान | बेलुका | रु: the same layout as the co-op's handwritten card. */
export function DayTable({ rows }: { rows: DayRow[] }) {
  const { t, lang } = useLang();
  const cell = (ml: number | null, missed: boolean) =>
    ml == null ? <td class={missed ? 'missed' : 'none'}>{missed ? '✗' : '–'}</td> : <td>{formatLitres(ml, lang)}</td>;
  const tot = rows.reduce((a, r) => ({ am: a.am + (r.am ?? 0), pm: a.pm + (r.pm ?? 0), rs: a.rs + (r.paisa ?? 0) }), { am: 0, pm: 0, rs: 0 });
  return (
    <div class="card">
      <h2>{t('tableTitle')}</h2>
      <table class="daytable" data-daytable>
        <thead><tr><th scope="col">{t('colDay')}</th><th scope="col">{t('am')}</th><th scope="col">{t('pm')}</th><th scope="col">{t('colRs')}</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date}>
              <th scope="row">{digits(r.bsDay, lang)}</th>
              {cell(r.am, r.amMissed)}{cell(r.pm, r.pmMissed)}
              <td class={r.unpriced ? 'missed' : ''}>{r.paisa == null ? (r.unpriced ? '?' : '–') : formatMoney(r.paisa, lang, false)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">{t('tableTotal')}</th><td>{formatLitres(tot.am, lang)}</td><td>{formatLitres(tot.pm, lang)}</td><td>{formatMoney(tot.rs, lang, false)}</td></tr></tfoot>
      </table>
    </div>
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
