// Bikram Sambat helpers. Internally every day is an AD ISO string "YYYY-MM-DD"
// (stable, sortable, timezone-free); BS is computed for display and for periods.
import NepaliDate from 'nepali-date-converter';

export interface BS {
  y: number;
  m: number; // 1..12 (Baisakh = 1)
  d: number;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function isoFromParts(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Local calendar day of a JS Date. */
export function isoOfDate(date: Date): string {
  return isoFromParts(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function localDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function addDays(iso: string, n: number): string {
  const dt = localDate(iso);
  dt.setDate(dt.getDate() + n);
  return isoOfDate(dt);
}

export function daysBetween(a: string, b: string): number {
  const ms = localDate(b).getTime() - localDate(a).getTime();
  return Math.round(ms / 86400000);
}

export function weekday(iso: string): number {
  return localDate(iso).getDay();
}

export function adToBs(iso: string): BS {
  const nd = NepaliDate.fromAD(localDate(iso));
  return { y: nd.getYear(), m: nd.getMonth() + 1, d: nd.getDate() };
}

export function bsToAd(y: number, m: number, d: number): string {
  const nd = new NepaliDate(y, m - 1, d);
  return isoOfDate(nd.toJsDate());
}

export function nextBsMonth(y: number, m: number): { y: number; m: number } {
  return m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
}

export function prevBsMonth(y: number, m: number): { y: number; m: number } {
  return m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
}

const dimCache = new Map<string, number>();
/** Number of days in a BS month (29..32), derived from the converter's own table. */
export function daysInBsMonth(y: number, m: number): number {
  const k = `${y}-${m}`;
  const hit = dimCache.get(k);
  if (hit) return hit;
  const n = nextBsMonth(y, m);
  const v = daysBetween(bsToAd(y, m, 1), bsToAd(n.y, n.m, 1));
  dimCache.set(k, v);
  return v;
}

export const BS_MIN_YEAR = 2000;
export const BS_MAX_YEAR = 2089;
