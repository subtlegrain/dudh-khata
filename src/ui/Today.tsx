import { useEffect, useRef, useState } from 'preact/hooks';
import { addDays } from '../core/bs';
import { digits, formatLitres, formatTenths, parseDecimal, toLatinDigits } from '../core/format';
import { entryKey, indexEntries, lastSameShift, looksTooBig, MAX_ML, stepDown, stepUp } from '../core/milk';
import type { Entry, Shift } from '../core/types';
import { useLang } from './ctx';
import { dayLabel } from './dates';
import { IconCheck, IconLeft, IconMinus, IconMoon, IconPlus, IconRight, IconSun } from './icons';
import { removeEntry, saveEntry, useData } from './store';
import { toast } from './Toast';
import type { ComponentChildren } from 'preact';

interface Props {
  date: string;
  setDate: (d: string) => void;
  today: string;
  nowShift: Shift;
  children?: ComponentChildren; // period summary slot
}

function mlToDraft(ml: number): string {
  return String(ml / 1000);
}

export function Today({ date, setDate, today, nowShift, children }: Props) {
  const { t, lang } = useLang();
  const { data } = useData();
  const idx = indexEntries(data.entries);
  const isToday = date === today;

  const defaultShift = (): Shift => {
    if (isToday) return nowShift;
    return idx.has(entryKey(date, 'am')) && !idx.has(entryKey(date, 'pm')) ? 'pm' : 'am';
  };
  const [shift, setShift] = useState<Shift>(defaultShift);
  const lastKey = useRef(`${date}`);
  // Re-pick the card when the day changes or the clock crosses 2 pm.
  useEffect(() => {
    if (lastKey.current !== date || isToday) setShift(defaultShift());
    lastKey.current = date;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, isToday && nowShift]);

  const existing = idx.get(entryKey(date, shift));
  const prev = lastSameShift(data.entries, date, shift);
  const [draft, setDraft] = useState('0');
  const [fat, setFat] = useState('');
  const [snf, setSnf] = useState('');
  const [error, setError] = useState('');
  const [confirmBig, setConfirmBig] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const tenthsToDraft = (v: number | null | undefined) => (v != null ? String(v / 10) : '');

  useEffect(() => {
    const base = existing ?? prev;
    setDraft(mlToDraft(base?.ml ?? 0));
    // The slip's fat/SNF changes little day to day, so prefill it like the litres.
    setFat(tenthsToDraft(base?.fat));
    setSnf(tenthsToDraft(base?.snf));
    setError('');
    setConfirmBig(false);
    setConfirmDel(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, shift, existing?.updatedAt, data.entries.length === 0]);

  const ml = Math.round(parseDecimal(draft) * 1000);
  const valid = Number.isFinite(ml) && ml >= 0 && ml <= MAX_ML;
  const shiftName = t(shift);
  const neverLogged = data.entries.length === 0;
  const fatSnf = data.settings.fatSnf;

  const pct = (s: string): number | null | undefined => {
    if (!s.trim()) return null;
    const n = parseDecimal(s);
    if (!Number.isFinite(n) || n < 0 || n > 20) return undefined;
    return Math.round(n * 10);
  };

  // Saved and untouched: show a calm confirmation instead of the big button.
  const unchanged = !!existing && valid && ml === existing.ml
    && (!fatSnf || (pct(fat) === (existing.fat ?? null) && pct(snf) === (existing.snf ?? null)));

  const edit = (v: string) => { setDraft(v); setError(''); setConfirmBig(false); };
  const bump = (up: boolean, step: number) => {
    const cur = valid ? ml : 0;
    edit(mlToDraft(up ? stepUp(cur, step) : stepDown(cur, step)));
  };

  const commit = () => {
    let f: number | null = null, s: number | null = null;
    if (fatSnf) {
      const pf = pct(fat), ps = pct(snf);
      if (pf === undefined || ps === undefined) { setError(t('invalidPercent')); return; }
      f = pf; s = ps;
    } else {
      f = existing?.fat ?? null; s = existing?.snf ?? null;
    }
    const e: Entry = { date, shift, ml, fat: f, snf: s, updatedAt: Date.now() };
    saveEntry(e);
    setConfirmBig(false);
    toast(t('savedToast', { shift: shiftName, litres: formatLitres(ml, lang) }));
  };

  const onSave = (ev: Event) => {
    ev.preventDefault();
    if (!valid) { setError(t('invalidLitres')); return; }
    if (date > today) { setError(t('future')); return; }
    if (!confirmBig && looksTooBig(ml, prev?.ml)) { setConfirmBig(true); return; }
    commit();
  };

  const shiftBtn = (s: Shift) => {
    const e = idx.get(entryKey(date, s));
    return (
      <button type="button" class={s} aria-pressed={shift === s} onClick={() => setShift(s)} data-shift={s}>
        <span class="head">{s === 'am' ? <IconSun /> : <IconMoon />}{t(s)}</span>
        <span class="sub">{e ? `${formatLitres(e.ml, lang)} ${t('litreShort')} ✓` : t('notRecorded')}</span>
      </button>
    );
  };

  const state = unchanged ? 'saved' : existing ? 'edited' : 'unsaved';
  const step = (up: boolean, n: number, label: string, cls: string) => (
    <button type="button" class={cls} aria-label={`${t(up ? 'more' : 'less')} ${label}`} onClick={() => bump(up, n)} data-step={`${up ? '+' : '-'}${n}`}>
      {up ? <IconPlus /> : <IconMinus />}<span>{label}</span>
    </button>
  );

  return (
    <>
      <div class="daybar">
        <button class="iconbtn" aria-label={t('prevDay')} onClick={() => setDate(addDays(date, -1))}><IconLeft /></button>
        <div class="daytitle">
          <strong>{dayLabel(date, lang)}</strong>
          {isToday ? <span class="pill">{t('today')}</span>
            : <button class="linkbtn" onClick={() => setDate(today)}>{t('backToToday')}</button>}
        </div>
        <button class="iconbtn" aria-label={t('nextDay')} disabled={date >= today} onClick={() => setDate(addDays(date, 1))}><IconRight /></button>
      </div>

      <div class="seg">{shiftBtn('am')}{shiftBtn('pm')}</div>

      <form class={`card milk ${shift}`} onSubmit={onSave}>
        <label class="milklabel" for="litres">{t(shift === 'am' ? 'amMilk' : 'pmMilk')}: {t('litresLabel')}</label>
        <div class="stepper">
          {step(false, 500, digits('0.5', lang), 'stepbtn')}
          <div class={`litres ${state}`} data-state={state}>
            <input id="litres" inputMode="decimal" autoComplete="off" value={digits(draft, lang)}
              onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
              onInput={(e) => edit(toLatinDigits((e.currentTarget as HTMLInputElement).value))} />
            <span>{t('litre')}</span>
          </div>
          {step(true, 500, digits('0.5', lang), 'stepbtn')}
        </div>
        <div class="finesteps">
          {step(false, 100, t('step01'), 'btn quiet')}
          {step(true, 100, t('step01'), 'btn quiet')}
        </div>
        {prev && !existing && <p class="muted small center">{t('lastSame', { shift: shiftName, litres: formatLitres(prev.ml, lang) })}</p>}

        {fatSnf && (
          <div class="row">
            <label class="field">{t('fatLabel')}
              <input inputMode="decimal" name="fat" value={digits(fat, lang)} placeholder={t('optionalSlip')} onInput={(e) => { setFat(toLatinDigits((e.currentTarget as HTMLInputElement).value)); setError(''); }} />
            </label>
            <label class="field">{t('snfLabel')}
              <input inputMode="decimal" name="snf" value={digits(snf, lang)} placeholder={t('optionalSlip')} onInput={(e) => { setSnf(toLatinDigits((e.currentTarget as HTMLInputElement).value)); setError(''); }} />
            </label>
          </div>
        )}

        {error && <p class="err" role="alert">{error}</p>}
        {confirmBig ? (
          <div class="confirm" role="alert" data-confirm-big>
            <strong>{t('bigConfirm', { litres: formatLitres(ml, lang) })}</strong>
            <div class="row">
              <button type="button" class="btn quiet" onClick={() => { setConfirmBig(false); document.getElementById('litres')?.focus(); }}>{t('cancel')}</button>
              <button type="submit" class="btn primary" data-confirm-yes><IconCheck />{t('confirmYes')}</button>
            </div>
          </div>
        ) : unchanged ? (
          <p class="savedbanner" role="status" data-saved-banner>
            <IconCheck />{t('savedToast', { shift: shiftName, litres: formatLitres(existing!.ml, lang) })}
            {existing!.fat != null && ` · ${t('fatLabel')} ${formatTenths(existing!.fat, lang)}`}
            {existing!.snf != null && ` · ${t('snfLabel')} ${formatTenths(existing!.snf, lang)}`}
          </p>
        ) : (
          <button class="btn primary big block" type="submit" data-save>
            <IconCheck />{t(existing ? 'updateShift' : 'saveShift', { shift: shiftName })}
          </button>
        )}
        {neverLogged && <p class="hint">{t('emptyHint')}</p>}
        {ml === 0 && valid && !neverLogged && !unchanged && <p class="muted small center">{t('zeroHint')}</p>}
      </form>

      {children}

      {existing && (
        <div class="delrow">
          {!confirmDel
            ? <button class="linkbtn muted" onClick={() => setConfirmDel(true)} data-del>{t('deleteEntry')} ({shiftName})</button>
            : <>
              <span>{t('deleteConfirm')}</span>
              <button class="btn danger" onClick={() => { removeEntry(existing); setConfirmDel(false); toast(t('deleted')); }} data-del-yes>{t('deleteEntry')}</button>
              <button class="btn quiet" onClick={() => setConfirmDel(false)}>{t('cancel')}</button>
            </>}
        </div>
      )}
    </>
  );
}
