import { useRef, useState } from 'preact/hooks';
import { formatLitres, formatMoney, formatInt, type Lang } from '../core/format';
import type { Period } from '../core/periods';
import { shareText } from '../core/shareText';
import { summarize, type PeriodSummary } from '../core/summary';
import type { Shift } from '../core/types';
import type { LangCtx } from './ctx';
import { useLang } from './ctx';
import { periodLabel } from './dates';
import { IconCopy, IconShare } from './icons';
import { rateLine } from './rateText';
import { copyText, Sheet } from './Sheet';
import { useData } from './store';
import { toast } from './Toast';

const FONT = '"Noto Sans Devanagari", system-ui, sans-serif';

/** Draws the period card the farmer shows at the collection centre. */
function drawCard(s: PeriodSummary, label: string, lang: Lang, t: LangCtx['t']): HTMLCanvasElement {
  const W = 720, H = s.paid != null ? 900 : 700;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f6efdf'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2f5d3a'; g.fillRect(0, 0, W, 120);
  g.fillStyle = '#fff'; g.font = `700 44px ${FONT}`; g.textBaseline = 'middle';
  g.fillText(t('appName'), 40, 62);
  g.font = `400 28px ${FONT}`; g.textAlign = 'right'; g.fillText(label, W - 40, 62); g.textAlign = 'left';

  let y = 190;
  g.fillStyle = '#65554a'; g.font = `400 30px ${FONT}`;
  g.fillText(`${t('totalMilk')}: ${formatLitres(s.ml, lang)} ${t('litre')} · ${t('milkings', { n: formatInt(s.milkings, lang) })}`, 40, y);
  if (s.missed) { y += 46; g.fillStyle = '#a8261d'; g.fillText(t('missedN', { n: formatInt(s.missed, lang) }), 40, y); }
  y += 80;
  g.fillStyle = '#2f5d3a'; g.font = `700 34px ${FONT}`; g.fillText(t('dairyOwes'), 40, y);
  y += 90;
  g.fillStyle = '#261b13'; g.font = `700 96px ${FONT}`; g.fillText(formatMoney(s.expected, lang), 40, y);
  if (s.paid != null && s.diff != null) {
    y += 100;
    g.font = `400 34px ${FONT}`; g.fillStyle = '#261b13'; g.fillText(t('dairyPaid'), 40, y);
    g.font = `700 44px ${FONT}`; g.textAlign = 'right'; g.fillText(formatMoney(s.paid, lang), W - 40, y); g.textAlign = 'left';
    y += 60;
    const amt = formatMoney(Math.abs(s.diff), lang, false);
    const txt = s.diff === 0 ? t('diffMatch') : s.diff < 0 ? t('diffShort', { amt }) : t('diffOver', { amt });
    g.fillStyle = s.diff < 0 ? '#a8261d' : s.diff > 0 ? '#e2a52b' : '#2f5d3a';
    g.beginPath(); g.roundRect(40, y, W - 80, 110, 20); g.fill();
    g.fillStyle = s.diff > 0 ? '#261b13' : '#fff'; g.font = `700 52px ${FONT}`; g.textAlign = 'center';
    g.fillText(txt, W / 2, y + 58); g.textAlign = 'left';
    y += 110;
  }
  if (s.feed > 0) {
    y += 70; g.fillStyle = '#261b13'; g.font = `400 30px ${FONT}`;
    g.fillText(`${t('feedTotal')}: ${formatMoney(s.feed, lang)} · ${t('netIncome')}: ${formatMoney(s.net, lang)}`, 40, y);
  }
  g.fillStyle = '#65554a'; g.font = `400 24px ${FONT}`; g.fillText(t('shareFooter'), 40, H - 36);
  return c;
}

async function toBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => { try { c.toBlob((b) => res(b), 'image/png'); } catch { res(null); } });
}

export function ShareButton({ period, today, nowShift }: { period: Period; today: string; nowShift: Shift }) {
  const { t, lang } = useLang();
  const { data } = useData();
  const [sheet, setSheet] = useState<{ text: string; img: string | null } | null>(null);
  const preRef = useRef<HTMLPreElement>(null);

  const onShare = async () => {
    const s = summarize(data, period, today, nowShift);
    const label = periodLabel(period, lang);
    const text = shareText(s, label, s.rateSpans.map((r) => rateLine(r.rate, lang, t)), lang, t);
    let img: string | null = null;
    let blob: Blob | null = null;
    try {
      await Promise.race([document.fonts.load(`700 40px ${FONT}`), new Promise((r) => setTimeout(r, 400))]);
      const c = drawCard(s, label, lang, t);
      img = c.toDataURL('image/png');
      blob = await toBlob(c);
    } catch { /* canvas unavailable: text only */ }
    setSheet({ text, img });

    let shared = false;
    try {
      if (blob && navigator.canShare) {
        const file = new File([blob], `dudh-khata-${period.key}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); shared = true; }
      }
    } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    if (!shared) {
      try { if (navigator.share) { await navigator.share({ text }); shared = true; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    }
    if (shared) { toast(t('sharedOk')); return; }
    if (await copyText(text)) toast(t('copied'));
  };

  return (
    <>
      <button class="btn primary big block" onClick={onShare} data-share><IconShare />{t('share')}</button>
      {sheet && (
        <Sheet title={t('shareSheetTitle')} onClose={() => setSheet(null)}>
          {sheet.img && <img src={sheet.img} alt={t('shareSheetTitle')} />}
          <pre ref={preRef} data-share-text>{sheet.text}</pre>
          <button class="btn primary block" onClick={async () => toast((await copyText(sheet.text, preRef.current)) ? t('copied') : t('copyFailed'))}>
            <IconCopy />{t('copy')}
          </button>
        </Sheet>
      )}
    </>
  );
}
