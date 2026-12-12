// Backups: a readable JSON file, plus a compact lz-string text code small enough
// for a QR when the khata is young.
import LZString from 'lz-string';
import { DEFAULT_SETTINGS, type Data, type Entry, type Feed, type Payment, type Rate, type Shift } from './types';

export const APP_ID = 'dudh-khata';
export const VERSION = 1;

export interface BackupFile { app: string; v: number; exportedAt: string; data: Data }

export function toFile(data: Data, now = new Date()): string {
  const f: BackupFile = { app: APP_ID, v: VERSION, exportedAt: now.toISOString(), data };
  return JSON.stringify(f, null, 1);
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const int = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);
const optTenths = (x: unknown) => x == null || int(x);

function check(data: unknown): Data {
  const d = data as Data;
  if (!d || !Array.isArray(d.entries) || !Array.isArray(d.rates) || !Array.isArray(d.payments) || !Array.isArray(d.feeds)) throw new Error('shape');
  for (const e of d.entries) {
    if (!ISO.test(e.date) || (e.shift !== 'am' && e.shift !== 'pm') || !int(e.ml) || e.ml < 0 || !optTenths(e.fat) || !optTenths(e.snf)) throw new Error('entry');
  }
  for (const r of d.rates) {
    if (typeof r.id !== 'string' || !ISO.test(r.from) || (r.mode !== 'flat' && r.mode !== 'fatsnf') || !int(r.perLitre) || !int(r.fatRate) || !int(r.snfRate)) throw new Error('rate');
  }
  for (const p of d.payments) if (typeof p.period !== 'string' || !int(p.paisa)) throw new Error('payment');
  for (const f of d.feeds) if (typeof f.id !== 'string' || !ISO.test(f.date) || !int(f.paisa)) throw new Error('feed');
  const s = { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) };
  if (s.periodType !== '15' && s.periodType !== 'month') s.periodType = '15';
  s.fatSnf = !!s.fatSnf;
  return { entries: d.entries, rates: d.rates, payments: d.payments, feeds: d.feeds, settings: s };
}

export function fromFile(text: string): Data {
  const f = JSON.parse(text) as BackupFile;
  if (!f || f.app !== APP_ID) throw new Error('not a dudh-khata backup');
  return check(f.data);
}

type CEntry = [string, 0 | 1, number, number | null, number | null];
interface Compact {
  v: number;
  e: CEntry[];
  r: [string, string, 0 | 1, number, number, number][];
  p: [string, number][];
  f: [string, string, number, string][];
  s: [string, 0 | 1];
}

export function toCode(d: Data): string {
  const c: Compact = {
    v: VERSION,
    e: d.entries.map((e) => [e.date, e.shift === 'am' ? 0 : 1, e.ml, e.fat ?? null, e.snf ?? null]),
    r: d.rates.map((r) => [r.id, r.from, r.mode === 'flat' ? 0 : 1, r.perLitre, r.fatRate, r.snfRate]),
    p: d.payments.map((p) => [p.period, p.paisa]),
    f: d.feeds.map((f) => [f.id, f.date, f.paisa, f.note]),
    s: [d.settings.periodType, d.settings.fatSnf ? 1 : 0],
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(c));
}

export function fromCode(code: string): Data {
  const json = LZString.decompressFromEncodedURIComponent(code.trim().replace(/\s+/g, ''));
  if (!json) throw new Error('bad code');
  const c = JSON.parse(json) as Compact;
  if (!c || c.v !== VERSION) throw new Error('bad version');
  const now = Date.now();
  const entries: Entry[] = c.e.map(([date, s, ml, fat, snf]) => ({ date, shift: (s ? 'pm' : 'am') as Shift, ml, fat, snf, updatedAt: now }));
  const rates: Rate[] = c.r.map(([id, from, m, perLitre, fatRate, snfRate]) => ({ id, from, mode: m ? 'fatsnf' : 'flat', perLitre, fatRate, snfRate }));
  const payments: Payment[] = c.p.map(([period, paisa]) => ({ period, paisa, updatedAt: now }));
  const feeds: Feed[] = c.f.map(([id, date, paisa, note]) => ({ id, date, paisa, note }));
  return check({ entries, rates, payments, feeds, settings: { periodType: c.s[0] === 'month' ? 'month' : '15', fatSnf: !!c.s[1] } });
}

/** QR codes stay scannable on a cheap phone camera up to about 2 KB. */
export const QR_LIMIT = 2000;
export const fitsQr = (code: string) => code.length <= QR_LIMIT;
