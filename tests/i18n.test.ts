import { describe, expect, it } from 'vitest';
import { en, ne } from '../src/i18n/strings';
import { translate } from '../src/i18n/t';

describe('i18n', () => {
  it('every key exists in both languages and is non-empty', () => {
    const neKeys = Object.keys(ne).sort();
    const enKeys = Object.keys(en).sort();
    expect(enKeys).toEqual(neKeys);
    for (const k of neKeys) {
      expect((ne as Record<string, string>)[k].trim(), `ne.${k}`).not.toBe('');
      expect((en as Record<string, string>)[k].trim(), `en.${k}`).not.toBe('');
    }
  });
  it('placeholders match across languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(ne) as (keyof typeof ne)[]) expect(ph(en[k]), k).toBe(ph(ne[k]));
  });
  it('12 months and 7 weekdays', () => {
    expect(ne.months.split(',')).toHaveLength(12);
    expect(en.months.split(',')).toHaveLength(12);
    expect(ne.weekdays.split(',')).toHaveLength(7);
    expect(en.weekdays.split(',')).toHaveLength(7);
  });
  it('fills placeholders', () => {
    expect(translate('ne', 'saveShift', { shift: 'बिहान' })).toBe('बिहानको दूध टिप्नुहोस्');
  });
});

describe('Nepali wording', () => {
  it('uses टिप्नु for recording milk, भाउ for rate, एसएनएफ in Nepali', () => {
    expect(ne.saveShift).toBe('{shift}को दूध टिप्नुहोस्');
    expect(ne.updateShift).toBe('{shift}को दूध सच्याउनुहोस्');
    expect(ne.navRates).toBe('भाउ');
    expect(ne.ratesTitle).toBe('डेरीको दूधको भाउ');
    expect(ne.diffShort).toBe('रु {amt} कम आयो');
    for (const [k, v] of Object.entries(ne)) expect(v, k).not.toMatch(/SNF/);
    expect(ne.nextDay).toBe('अर्को दिन');
    expect(ne.prevDay).toBe('अघिल्लो दिन');
  });
});
