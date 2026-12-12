import { useState } from 'preact/hooks';
import { digits, rupeesToPaisa, toLatinDigits } from '../core/format';
import { sortRates } from '../core/pricing';
import { firstEntryDate } from '../core/milk';
import type { PeriodType, Rate } from '../core/types';
import { BsDatePicker } from './BsDatePicker';
import { useLang } from './ctx';
import { fullBs } from './dates';
import { IconCheck, IconTrash } from './icons';
import { rateLine } from './rateText';
import { removeRate, saveRate, saveSettings, uid, useData } from './store';
import { toast } from './Toast';
import type { ComponentChildren } from 'preact';

export function Rates({ today, children }: { today: string; children?: ComponentChildren }) {
  const { t, lang, setLang } = useLang();
  const { data } = useData();
  const s = data.settings;
  // The first rate usually has to cover milk already logged, so start it at the first entry.
  const [from, setFrom] = useState(() => (data.rates.length === 0 ? firstEntryDate(data.entries) ?? today : today));
  const [mode, setMode] = useState<Rate['mode']>('flat');
  const [perLitre, setPerLitre] = useState('');
  const [fatRate, setFatRate] = useState('');
  const [snfRate, setSnfRate] = useState('');
  const [error, setError] = useState('');
  const effMode = s.fatSnf ? mode : 'flat';

  const onAdd = (ev: Event) => {
    ev.preventDefault();
    const r: Rate = { id: uid(), from, mode: effMode, perLitre: 0, fatRate: 0, snfRate: 0 };
    if (effMode === 'flat') {
      r.perLitre = rupeesToPaisa(perLitre);
      if (!(r.perLitre > 0)) { setError(t('invalidRate')); return; }
    } else {
      r.fatRate = rupeesToPaisa(fatRate);
      r.snfRate = rupeesToPaisa(snfRate);
      if (!(r.fatRate >= 0) || !(r.snfRate >= 0) || r.fatRate + r.snfRate === 0) { setError(t('invalidRate')); return; }
    }
    saveRate(r);
    setError('');
    setPerLitre(''); setFatRate(''); setSnfRate('');
    toast(t('rateSaved'));
  };

  const money = (v: string, set: (s: string) => void, label: string, name: string) => (
    <label class="field">{label}
      <input inputMode="decimal" name={name} value={digits(v, lang)} onInput={(e) => { set(toLatinDigits((e.currentTarget as HTMLInputElement).value)); setError(''); }} />
    </label>
  );

  const list = sortRates(data.rates).reverse();

  return (
    <>
      <h1>{t('ratesTitle')}</h1>
      <p class="muted">{t('ratesIntro')}</p>

      <form class="card" onSubmit={onAdd}>
        <BsDatePicker value={from} onChange={setFrom} legend={t('rateFrom')} />
        {s.fatSnf && (
          <div class="seg">
            <button type="button" class="plain" aria-pressed={mode === 'flat'} onClick={() => setMode('flat')}>{t('rateModeFlat')}</button>
            <button type="button" class="plain" aria-pressed={mode === 'fatsnf'} onClick={() => setMode('fatsnf')}>{t('rateModeFat')}</button>
          </div>
        )}
        {effMode === 'flat'
          ? money(perLitre, setPerLitre, t('perLitre'), 'perLitre')
          : <div class="row">{money(fatRate, setFatRate, t('fatRate'), 'fatRate')}{money(snfRate, setSnfRate, t('snfRate'), 'snfRate')}</div>}
        {error && <p class="err" role="alert">{error}</p>}
        <button class="btn primary block" type="submit" data-add-rate><IconCheck />{t('addRate')}</button>
      </form>

      <div class="card">
        {list.length === 0 ? <p class="muted">{t('noRates')}</p> : (
          <ul class="list">
            {list.map((r) => (
              <li>
                <div><strong>{rateLine(r, lang, t)}</strong><span class="muted small">{t('fromDate', { date: fullBs(r.from, lang) })}</span></div>
                <button class="iconbtn" aria-label={`${t('remove')}: ${rateLine(r, lang, t)}`} onClick={() => removeRate(r.id)}><IconTrash /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2>{t('settingsTitle')}</h2>
      <div class="card">
        <p><strong>{t('language')}</strong></p>
        <div class="seg">
          <button type="button" class="plain" lang="ne" aria-pressed={lang === 'ne'} onClick={() => setLang('ne')} data-lang="ne">{t('langNe')}</button>
          <button type="button" class="plain" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')} data-lang="en">{t('langEn')}</button>
        </div>
      </div>
      <div class="card">
        <p><strong>{t('periodType')}</strong></p>
        <div class="seg">
          {(['15', 'month'] as PeriodType[]).map((p) => (
            <button type="button" class="plain" aria-pressed={s.periodType === p} onClick={() => saveSettings({ ...s, periodType: p })}>
              {t(p === '15' ? 'period15' : 'periodMonth')}
            </button>
          ))}
        </div>
      </div>
      <div class="card">
        <label class="toggle">
          <input type="checkbox" role="switch" checked={s.fatSnf} onChange={(e) => saveSettings({ ...s, fatSnf: (e.currentTarget as HTMLInputElement).checked })} />
          <span>{t('fatSnfToggle')}</span>
        </label>
        <p class="muted small">{t('fatSnfHelp')}</p>
      </div>
      {children}
    </>
  );
}
