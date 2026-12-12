import { adToBs, bsToAd, BS_MAX_YEAR, daysInBsMonth } from '../core/bs';
import { digits } from '../core/format';
import { monthName } from '../i18n/t';
import { useLang } from './ctx';

interface Props { value: string; onChange: (iso: string) => void; max?: string; legend: string }

export function BsDatePicker({ value, onChange, legend }: Props) {
  const { t, lang } = useLang();
  const b = adToBs(value);
  const dim = daysInBsMonth(b.y, b.m);
  const set = (y: number, m: number, d: number) => onChange(bsToAd(y, m, Math.min(d, daysInBsMonth(y, m))));
  const years: number[] = [];
  for (let y = Math.max(2070, b.y - 5); y <= Math.min(BS_MAX_YEAR, b.y + 1); y++) years.push(y);
  return (
    <fieldset class="bsdate">
      <legend>{legend}</legend>
      <label class="field">{t('year')}
        <select value={b.y} onChange={(e) => set(Number((e.currentTarget as HTMLSelectElement).value), b.m, b.d)}>
          {years.map((y) => <option value={y}>{digits(y, lang)}</option>)}
        </select>
      </label>
      <label class="field">{t('month')}
        <select value={b.m} onChange={(e) => set(b.y, Number((e.currentTarget as HTMLSelectElement).value), b.d)}>
          {Array.from({ length: 12 }, (_, i) => <option value={i + 1}>{monthName(lang, i + 1)}</option>)}
        </select>
      </label>
      <label class="field">{t('day')}
        <select value={b.d} onChange={(e) => set(b.y, b.m, Number((e.currentTarget as HTMLSelectElement).value))}>
          {Array.from({ length: dim }, (_, i) => <option value={i + 1}>{digits(i + 1, lang)}</option>)}
        </select>
      </label>
    </fieldset>
  );
}
