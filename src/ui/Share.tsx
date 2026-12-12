import { useRef, useState } from 'preact/hooks';
import { formatLitres, formatMoney, formatInt, type Lang } from '../core/format';
import type { Period } from '../core/periods';
import { shareText } from '../core/shareText';
import { dayRows, diffKind, summarize, type DayRow, type PeriodSummary } from '../core/summary';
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
function drawCard(s: PeriodSummary, rows: DayRow[], label: string, lang: Lang, t: LangCtx['t']): HTMLCanvasElement {
  const W = 720, H = 2600; // drawn tall, cropped to content at the end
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
    const k = diffKind(s.diff);
    const txt = k === 'match' ? t('diffMatch') : k === 'short' ? t('diffShort', { amt }) : t('diffOver', { amt });
    g.fillStyle = k === 'short' ? '#a8261d' : k === 'over' ? '#e2a52b' : '#2f5d3a';
    g.beginPath(); g.roundRect(40, y, W - 80, 110, 20); g.fill();
    g.fillStyle = k === 'over' ? '#261b13' : '#fff'; g.font = `700 52px ${FONT}`; g.textAlign = 'center';
    g.fillText(txt, W / 2, y + 58); g.textAlign = 'left';
    y += 110;
  }
  if (s.feed > 0) {
    y += 70; g.fillStyle = '#261b13'; g.font = `400 30px ${FONT}`;
    g.fillText(`${t('feedTotal')}: ${formatMoney(s.feed, lang)} · ${t('netIncome')}: ${formatMoney(s.net, lang)}`, 40, y);
  }
  if (rows.length) {
    y += 70;
    g.fillStyle = '#261b13'; g.font = `700 30px ${FONT}`; g.fillText(t('tableTitle'), 40, y);
    y += 50;
    const cols = [90, 290, 470, W - 40]; // right edges: गते, बिहान, बेलुका, रु
    const row = (cells: string[], bold: boolean, colors?: string[]) => {
      g.font = `${bold ? 700 : 400} 26px ${FONT}`; g.textAlign = 'right';
      cells.forEach((c, i) => { g.fillStyle = colors?.[i] ?? '#261b13'; g.fillText(c, cols[i], y); });
      g.textAlign = 'left';
    };
    g.fillStyle = '#65554a';
    row([t('colDay'), t('am'), t('pm'), t('colRs')], true, ['#65554a', '#65554a', '#65554a', '#65554a']);
    y += 12; g.fillStyle = '#dfd1b6'; g.fillRect(40, y, W - 80, 2); y += 30;
    const red = '#a8261d', ink = '#261b13';
    const cell = (ml: number | null, missed: boolean) => (ml == null ? (missed ? '✗' : '–') : formatLitres(ml, lang));
    for (const r of rows) {
      row([formatInt(r.bsDay, lang), cell(r.am, r.amMissed), cell(r.pm, r.pmMissed), r.paisa == null ? (r.unpriced ? '?' : '–') : formatMoney(r.paisa, lang, false)],
        false, [ink, r.amMissed ? red : ink, r.pmMissed ? red : ink, r.unpriced ? red : ink]);
      y += 38;
    }
    g.fillStyle = '#261b13'; g.fillRect(40, y - 26, W - 80, 2); y += 10;
    const tot = rows.reduce((a, r) => ({ am: a.am + (r.am ?? 0), pm: a.pm + (r.pm ?? 0), rs: a.rs + (r.paisa ?? 0) }), { am: 0, pm: 0, rs: 0 });
    row([t('tableTotal'), formatLitres(tot.am, lang), formatLitres(tot.pm, lang), formatMoney(tot.rs, lang, false)], true);
  }
  y += 70;
  g.fillStyle = '#65554a'; g.font = `400 24px ${FONT}`; g.fillText(t('shareFooter'), 40, y);
  const out = document.createElement('canvas');
  out.width = W; out.height = y + 40;
  out.getContext('2d')!.drawImage(c, 0, 0);
  return out;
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
    const rows = dayRows(data, period, today, nowShift);
    const text = shareText(s, label, s.rateSpans.map((r) => rateLine(r.rate, lang, t)), lang, t, rows);
    let img: string | null = null;
    let blob: Blob | null = null;
    try {
      await Promise.race([document.fonts.load(`700 40px ${FONT}`), new Promise((r) => setTimeout(r, 400))]);
      const c = drawCard(s, rows, label, lang, t);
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
