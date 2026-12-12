// One place for every number the farmer sees.
// Money is always integer paisa (1 rupee = 100 paisa). Litres are stored as integer millilitres.

export type Lang = 'ne' | 'en';

const DEV = '०१२३४५६७८९';

export function toDevanagari(s: string): string {
  return s.replace(/[0-9]/g, (d) => DEV[Number(d)]);
}

export function toLatinDigits(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEV.indexOf(d)));
}

export function digits(s: string | number, lang: Lang): string {
  const str = String(s);
  return lang === 'ne' ? toDevanagari(str) : str;
}

/** South Asian grouping: 123456 -> "1,23,456"; 12345678 -> "1,23,45,678". */
export function groupLakh(intStr: string): string {
  const neg = intStr.startsWith('-');
  const s = neg ? intStr.slice(1) : intStr;
  if (s.length <= 3) return (neg ? '-' : '') + s;
  const last3 = s.slice(-3);
  let rest = s.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return (neg ? '-' : '') + parts.join(',') + ',' + last3;
}

export function formatInt(n: number, lang: Lang): string {
  return digits(groupLakh(String(Math.round(n))), lang);
}

/** 1842000 paisa -> "रु १८,४२०"; 1842050 -> "रु १८,४२०.५०". */
export function formatMoney(paisa: number, lang: Lang, withSymbol = true): string {
  const neg = paisa < 0;
  const abs = Math.abs(Math.round(paisa));
  const rupees = Math.floor(abs / 100);
  const p = abs % 100;
  let body = groupLakh(String(rupees));
  if (p) body += '.' + String(p).padStart(2, '0');
  body = digits(body, lang);
  const sym = lang === 'ne' ? 'रु ' : 'Rs ';
  return (neg ? '-' : '') + (withSymbol ? sym : '') + body;
}

/** 6500 ml -> "६.५"; 6000 -> "६"; 6250 -> "६.२५". Max two decimals. */
export function formatLitres(ml: number, lang: Lang): string {
  const neg = ml < 0;
  const abs = Math.abs(Math.round(ml));
  const whole = Math.floor(abs / 1000);
  const frac = Math.round((abs % 1000) / 10); // hundredths
  let s = groupLakh(String(whole));
  if (frac) s += '.' + String(frac).padStart(2, '0').replace(/0$/, '');
  return (neg ? '-' : '') + digits(s, lang);
}

/** Percent stored as tenths: 65 -> "६.५". */
export function formatTenths(t: number, lang: Lang): string {
  const s = (t / 10).toFixed(1).replace(/\.0$/, '');
  return digits(s, lang);
}

/** Parse what a user typed (Latin or Devanagari digits, comma or dot). Returns NaN if not a number. */
export function parseNumber(input: string): number {
  const s = toLatinDigits(input).replace(/,/g, '').replace(/।/g, '.').trim();
  if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '.' || s === '-') return NaN;
  return Number(s);
}

/**
 * Parse a small decimal the farmer typed (litres, fat %, SNF %). A single comma is a
 * decimal mark here ("6,5" = 6.5 L, as many Android keyboards type it), never a thousands
 * separator: no milking is in the thousands of litres.
 */
export function parseDecimal(input: string): number {
  const s = toLatinDigits(input).trim();
  if ((s.match(/,/g) ?? []).length > 1) return NaN;
  return parseNumber(s.replace(',', '.'));
}

export function rupeesToPaisa(input: string): number {
  const n = parseNumber(input);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export function litresToMl(input: string): number {
  const n = parseDecimal(input);
  return Number.isFinite(n) ? Math.round(n * 1000) : NaN;
}
