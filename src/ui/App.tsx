import { useEffect, useMemo, useState } from 'preact/hooks';
import { isoOfDate } from '../core/bs';
import { autoShift } from '../core/milk';
import type { Lang } from '../core/format';
import { translate } from '../i18n/t';
import { LangContext } from './ctx';
import { IconCan, IconCal, IconLedger, IconTag, IconToday } from './icons';
import { applyDocPrefs, loadBig, loadLang, saveBig, saveLang } from './prefs';
import { init, useData } from './store';
import { Today } from './Today';
import { Month } from './Month';
import { Rates } from './Rates';
import { Hisab, PeriodMini } from './Hisab';
import { ShareButton } from './Share';
import { Backup } from './Backup';
import { ToastHost } from './Toast';
import { useNow } from './useNow';

export type Tab = 'today' | 'month' | 'hisab' | 'rates';

export function App() {
  const [lang, setLang] = useState<Lang>(loadLang);
  const [big, setBig] = useState<boolean>(loadBig);
  const [tab, setTab] = useState<Tab>('today');
  const now = useNow();
  const today = isoOfDate(now);
  const nowShift = autoShift(now);
  const [date, setDate] = useState(today);
  const { ready, persistent } = useData();
  useEffect(() => { void init(); }, []);
  // When the day rolls over while the app is open, follow it.
  const [lastToday, setLastToday] = useState(today);
  if (lastToday !== today) { setLastToday(today); if (date === lastToday) setDate(today); }
  applyDocPrefs(lang, big);
  const ctx = useMemo(() => ({
    lang,
    t: (k: Parameters<typeof translate>[1], v?: Record<string, string | number>) => translate(lang, k, v),
    setLang: (l: Lang) => { setLang(l); saveLang(l); },
  }), [lang]);
  const t = ctx.t;
  const go = (x: Tab) => { setTab(x); window.scrollTo(0, 0); };
  const goBackup = () => {
    setTab('rates');
    setTimeout(() => document.getElementById('backup')?.scrollIntoView({ block: 'start' }), 50);
  };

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
        </header>
        <main class="page" id="main" data-ready={ready ? '1' : '0'}>
          {!persistent && <p class="warn" role="alert">{t('storageWarn')}</p>}
          {ready && tab === 'today' && <Today date={date} setDate={setDate} today={today} nowShift={nowShift}><PeriodMini today={today} nowShift={nowShift} onOpen={() => go('hisab')} /></Today>}
          {ready && tab === 'month' && <Month today={today} nowShift={nowShift} openDay={(d) => { setDate(d); setTab('today'); window.scrollTo(0, 0); }} />}
          {ready && tab === 'hisab' && <Hisab today={today} nowShift={nowShift} goRates={() => go('rates')} goBackup={goBackup} shareSlot={(p) => <ShareButton period={p} today={today} nowShift={nowShift} />} />}
          {ready && tab === 'rates' && <Rates today={today}><Backup today={today} /></Rates>}
        </main>
        <ToastHost />
        <nav class="nav">
          {nav.map(([id, Icon, key]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); window.scrollTo(0, 0); }} data-tab={id}>
              <Icon />{t(key)}
            </button>
          ))}
        </nav>
      </div>
    </LangContext.Provider>
  );
}
