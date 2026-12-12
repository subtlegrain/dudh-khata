import { useMemo, useState } from 'preact/hooks';
import type { Lang } from '../core/format';
import { translate } from '../i18n/t';
import { LangContext } from './ctx';
import { IconCan, IconCal, IconLedger, IconTag, IconToday } from './icons';
import { applyDocPrefs, loadBig, loadLang, saveBig, saveLang } from './prefs';

export type Tab = 'today' | 'month' | 'hisab' | 'rates';

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang);
  const [big, setBig] = useState<boolean>(loadBig);
  const [tab, setTab] = useState<Tab>('today');
  applyDocPrefs(lang, big);
  const ctx = useMemo(() => ({ lang, t: (k: Parameters<typeof translate>[1], v?: Record<string, string | number>) => translate(lang, k, v) }), [lang]);
  const t = ctx.t;

  const nav: [Tab, () => preact.JSX.Element, Parameters<typeof translate>[1]][] = [
    ['today', IconToday, 'navToday'],
    ['month', IconCal, 'navMonth'],
    ['hisab', IconLedger, 'navHisab'],
    ['rates', IconTag, 'navRates'],
  ];

  return (
    <LangContext.Provider value={ctx}>
      <div class="shell">
        <header class="top">
          <div class="brand"><IconCan />{t('appName')}</div>
          <button class="chip" aria-pressed={big} aria-label={t('bigText')} onClick={() => { setBig(!big); saveBig(!big); }}>{t('bigTextShort')}</button>
          <button class="chip" aria-label={t('langToggle')} lang={lang === 'ne' ? 'en' : 'ne'} onClick={() => { const l = lang === 'ne' ? 'en' : 'ne'; setLang(l); saveLang(l); }}>{t('langToggleShort')}</button>
        </header>
        <main class="page" id="main">{t(nav.find((n) => n[0] === tab)![2])}</main>
        <nav class="nav">
          {nav.map(([id, Icon, key]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)} data-tab={id}>
              <Icon />{t(key)}
            </button>
          ))}
        </nav>
      </div>
    </LangContext.Provider>
  );
}
