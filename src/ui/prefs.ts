import type { Lang } from '../core/format';

// UI preferences live in localStorage so the first paint is already in the right language and size.
function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, v: string) {
  try { localStorage.setItem(key, v); } catch { /* private mode: keep in memory only */ }
}

export function loadLang(): Lang {
  return read('dk.lang') === 'en' ? 'en' : 'ne';
}
export function saveLang(l: Lang) { write('dk.lang', l); }
export function loadBig(): boolean { return read('dk.big') === '1'; }
export function saveBig(b: boolean) { write('dk.big', b ? '1' : '0'); }

export function applyDocPrefs(lang: Lang, big: boolean) {
  document.documentElement.lang = lang === 'ne' ? 'ne' : 'en';
  document.documentElement.classList.toggle('big', big);
}
