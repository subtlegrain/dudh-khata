// IndexedDB persistence via idb. Every call is guarded: if IndexedDB is missing or
// throws (private mode, sandboxed iframe, quota), the app keeps working in memory.
import { openDB, type IDBPDatabase } from 'idb';
import { entryKey } from '../core/milk';
import { DEFAULT_SETTINGS, emptyData, type Data, type Entry, type Feed, type Payment, type Rate, type Settings } from '../core/types';

const NAME = 'dudh-khata';
let dbp: Promise<IDBPDatabase | null> | null = null;
let healthy = true;

export function isPersistent() { return healthy; }

function db(): Promise<IDBPDatabase | null> {
  if (!dbp) {
    dbp = (async () => {
      try {
        if (typeof indexedDB === 'undefined') throw new Error('no idb');
        return await openDB(NAME, 1, {
          upgrade(d) {
            d.createObjectStore('entries');
            d.createObjectStore('rates', { keyPath: 'id' });
            d.createObjectStore('payments', { keyPath: 'period' });
            d.createObjectStore('feeds', { keyPath: 'id' });
            d.createObjectStore('meta');
          },
        });
      } catch {
        healthy = false;
        return null;
      }
    })();
  }
  return dbp;
}

async function run(fn: (d: IDBPDatabase) => Promise<unknown>): Promise<void> {
  try {
    const d = await db();
    if (!d) return;
    await fn(d);
  } catch {
    healthy = false;
  }
}

export async function loadAll(): Promise<Data> {
  const data = emptyData();
  try {
    const d = await db();
    if (!d) return data;
    data.entries = await d.getAll('entries');
    data.rates = await d.getAll('rates');
    data.payments = await d.getAll('payments');
    data.feeds = await d.getAll('feeds');
    const s = (await d.get('meta', 'settings')) as Settings | undefined;
    data.settings = { ...DEFAULT_SETTINGS, ...(s ?? {}) };
  } catch {
    healthy = false;
  }
  return data;
}

export const putEntry = (e: Entry) => run((d) => d.put('entries', e, entryKey(e.date, e.shift)));
export const deleteEntry = (e: Entry) => run((d) => d.delete('entries', entryKey(e.date, e.shift)));
export const putRate = (r: Rate) => run((d) => d.put('rates', r));
export const deleteRate = (id: string) => run((d) => d.delete('rates', id));
export const putPayment = (p: Payment) => run((d) => d.put('payments', p));
export const deletePayment = (period: string) => run((d) => d.delete('payments', period));
export const putFeed = (f: Feed) => run((d) => d.put('feeds', f));
export const deleteFeed = (id: string) => run((d) => d.delete('feeds', id));
export const putSettings = (s: Settings) => run((d) => d.put('meta', s, 'settings'));

export async function replaceAll(data: Data): Promise<void> {
  await run(async (d) => {
    const tx = d.transaction(['entries', 'rates', 'payments', 'feeds', 'meta'], 'readwrite');
    await Promise.all([
      tx.objectStore('entries').clear(), tx.objectStore('rates').clear(), tx.objectStore('payments').clear(),
      tx.objectStore('feeds').clear(), tx.objectStore('meta').clear(),
    ]);
    for (const e of data.entries) tx.objectStore('entries').put(e, entryKey(e.date, e.shift));
    for (const r of data.rates) tx.objectStore('rates').put(r);
    for (const p of data.payments) tx.objectStore('payments').put(p);
    for (const f of data.feeds) tx.objectStore('feeds').put(f);
    tx.objectStore('meta').put(data.settings, 'settings');
    await tx.done;
  });
}
