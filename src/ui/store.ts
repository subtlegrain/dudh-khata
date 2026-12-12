// The whole khata is small (two milkings a day), so it lives in memory and every
// change is written through to IndexedDB.
import { useEffect, useState } from 'preact/hooks';
import { entryKey } from '../core/milk';
import { emptyData, type Data, type Entry, type Feed, type Payment, type Rate, type Settings } from '../core/types';
import * as db from '../storage/db';

let data: Data = emptyData();
let ready = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export async function init() {
  // Ask the browser not to evict the khata under storage pressure (cheap phones fill up).
  try { void navigator.storage?.persist?.(); } catch { /* not supported */ }
  data = await db.loadAll();
  ready = true;
  emit();
}

export function useData(): { data: Data; ready: boolean; persistent: boolean } {
  const [, setN] = useState(0);
  useEffect(() => {
    const l = () => setN((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return { data, ready, persistent: db.isPersistent() };
}

export function getData() { return data; }

function set(next: Partial<Data>) {
  data = { ...data, ...next };
  emit();
}

export function saveEntry(e: Entry) {
  const k = entryKey(e.date, e.shift);
  set({ entries: [...data.entries.filter((x) => entryKey(x.date, x.shift) !== k), e] });
  void db.putEntry(e).then(emit);
}

export function removeEntry(e: Entry) {
  const k = entryKey(e.date, e.shift);
  set({ entries: data.entries.filter((x) => entryKey(x.date, x.shift) !== k) });
  void db.deleteEntry(e).then(emit);
}

export function saveRate(r: Rate) {
  set({ rates: [...data.rates.filter((x) => x.id !== r.id && x.from !== r.from), r] });
  // Only one rate per start date: a second rate on the same day replaces the first.
  const dropped = data.rates.filter((x) => x.id !== r.id && x.from === r.from);
  for (const d of dropped) void db.deleteRate(d.id);
  void db.putRate(r).then(emit);
}

export function removeRate(id: string) {
  set({ rates: data.rates.filter((x) => x.id !== id) });
  void db.deleteRate(id).then(emit);
}

export function savePayment(p: Payment) {
  set({ payments: [...data.payments.filter((x) => x.period !== p.period), p] });
  void db.putPayment(p).then(emit);
}

export function removePayment(period: string) {
  set({ payments: data.payments.filter((x) => x.period !== period) });
  void db.deletePayment(period).then(emit);
}

export function saveFeed(f: Feed) {
  set({ feeds: [...data.feeds.filter((x) => x.id !== f.id), f] });
  void db.putFeed(f).then(emit);
}

export function removeFeed(id: string) {
  set({ feeds: data.feeds.filter((x) => x.id !== id) });
  void db.deleteFeed(id).then(emit);
}

export function saveSettings(s: Settings) {
  set({ settings: s });
  void db.putSettings(s).then(emit);
}

export async function replaceAll(next: Data) {
  data = next;
  emit();
  await db.replaceAll(next);
  emit();
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Tests/debugging hook: lets the smoke test wait for writes. */
export const isReady = () => ready;
