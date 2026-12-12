import { useEffect, useRef, useState } from 'preact/hooks';
import { addDays } from '../core/bs';
import { digits, formatLitres, formatTenths, parseDecimal, toLatinDigits } from '../core/format';
import { entryKey, indexEntries, lastSameShift, MAX_ML, stepDown, stepUp } from '../core/milk';
import type { Entry, Shift } from '../core/types';
import { useLang } from './ctx';
import { dayLabel } from './dates';
import { IconCheck, IconLeft, IconMinus, IconMoon, IconPlus, IconRight, IconSun, IconTrash } from './icons';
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

  useEffect(() => {
    const base = existing ?? prev;
    setDraft(mlToDraft(base?.ml ?? 0));
    setFat(existing?.fat != null ? String(existing.fat / 10) : '');
    setSnf(existing?.snf != null ? String(existing.snf / 10) : '');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, shift, existing?.updatedAt, data.entries.length === 0]);

  const ml = Math.round(parseDecimal(draft) * 1000);
  const valid = Number.isFinite(ml) && ml >= 0 && ml <= MAX_ML;
  const shiftName = t(shift);
  const neverLogged = data.entries.length === 0;

  const bump = (up: boolean) => {
    const cur = valid ? ml : 0;
    setDraft(mlToDraft(up ? stepUp(cur) : stepDown(cur)));
    setError('');
  };

  const pct = (s: string): number | null | undefined => {
    if (!s.trim()) return null;
    const n = parseDecimal(s);
    if (!Number.isFinite(n) || n < 0 || n > 20) return undefined;
    return Math.round(n * 10);
  };

  const onSave = (ev: Event) => {
    ev.preventDefault();
    if (!valid) { setError(t('invalidLitres')); return; }
    if (date > today) { setError(t('future')); return; }
    let f: number | null = null, s: number | null = null;
    if (data.settings.fatSnf) {
      const pf = pct(fat), ps = pct(snf);
      if (pf === undefined || ps === undefined) { setError(t('invalidPercent')); return; }
      f = pf; s = ps;
    } else {
      f = existing?.fat ?? null; s = existing?.snf ?? null;
    }
    const e: Entry = { date, shift, ml, fat: f, snf: s, updatedAt: Date.now() };
    saveEntry(e);
    toast(t('savedToast', { shift: shiftName, litres: formatLitres(ml, lang) }));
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
          <button type="button" class="stepbtn" aria-label={t('less')} onClick={() => bump(false)}><IconMinus /><span>{digits('0.5', lang)}</span></button>
          <div class="litres">
            <input id="litres" inputMode="decimal" autoComplete="off" value={digits(draft, lang)}
              onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
              onInput={(e) => { setDraft(toLatinDigits((e.currentTarget as HTMLInputElement).value)); setError(''); }} />
            <span>{t('litre')}</span>
          </div>
          <button type="button" class="stepbtn" aria-label={t('more')} onClick={() => bump(true)}><IconPlus /><span>{digits('0.5', lang)}</span></button>
        </div>
        {prev && !existing && <p class="muted small center">{t('lastSame', { shift: shiftName, litres: formatLitres(prev.ml, lang) })}</p>}

        {data.settings.fatSnf && (
          <div class="row">
            <label class="field">{t('fatLabel')}
              <input inputMode="decimal" value={digits(fat, lang)} placeholder={t('optionalSlip')} onInput={(e) => setFat(toLatinDigits((e.currentTarget as HTMLInputElement).value))} />
            </label>
            <label class="field">{t('snfLabel')}
              <input inputMode="decimal" value={digits(snf, lang)} placeholder={t('optionalSlip')} onInput={(e) => setSnf(toLatinDigits((e.currentTarget as HTMLInputElement).value))} />
            </label>
          </div>
        )}

        {error && <p class="err" role="alert">{error}</p>}
        <button class="btn primary big block" type="submit" data-save>
          <IconCheck />{t(existing ? 'updateShift' : 'saveShift', { shift: shiftName })}
        </button>
        {existing && (
          <p class="muted small center">
            {t('saved')}: {formatLitres(existing.ml, lang)} {t('litreShort')}
            {existing.fat != null && ` · ${t('fatLabel')} ${formatTenths(existing.fat, lang)}`}
            {existing.snf != null && ` · ${t('snfLabel')} ${formatTenths(existing.snf, lang)}`}
          </p>
        )}
        {neverLogged && <p class="hint">{t('emptyHint')}</p>}
        {ml === 0 && valid && !neverLogged && <p class="muted small center">{t('zeroHint')}</p>}
      </form>

      {children}

      {existing && (
        <button class="btn quiet block" onClick={() => { removeEntry(existing); toast(t('deleted')); }}>
          <IconTrash />{t('deleteEntry')} ({shiftName})
        </button>
      )}
    </>
  );
}
