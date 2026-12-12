import { useRef, useState } from 'preact/hooks';
import { fitsQr, fromCode, fromFile, toCode, toFile } from '../core/backup';
import { digits } from '../core/format';
import type { Data } from '../core/types';
import { useLang } from './ctx';
import { IconCopy, IconDown, IconUp } from './icons';
import { copyText, Sheet } from './Sheet';
import { getData, replaceAll } from './store';
import { toast } from './Toast';

export function Backup({ today }: { today: string }) {
  const { t, lang } = useLang();
  const [code, setCode] = useState('');
  const [qr, setQr] = useState<string | null>(null);
  const [tooBig, setTooBig] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const [pending, setPending] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const exportFile = () => {
    try {
      const blob = new Blob([toFile(getData())], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `dudh-khata-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast(t('fileSaved'));
    } catch { setErr(t('badBackup')); }
  };

  const makeCode = async () => {
    const c = toCode(getData());
    setCode(c);
    setQr(null); setTooBig(null);
    if (fitsQr(c)) {
      try {
        const QR = await import('qrcode');
        setQr(await QR.toDataURL(c, { errorCorrectionLevel: 'L', margin: 2, width: 320 }));
      } catch { /* QR is a bonus; the code is still there */ }
    } else {
      setTooBig(digits((c.length / 1024).toFixed(1), lang));
    }
  };

  const ask = (parse: () => Data) => {
    try { setPending(parse()); setErr(''); } catch { setErr(t('badBackup')); }
  };

  const onFile = async (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    const text = await f.text();
    ask(() => fromFile(text));
    (e.currentTarget as HTMLInputElement).value = '';
  };

  return (
    <div class="card" id="backup">
      <h2>{t('backupTitle')}</h2>
      <p class="muted small">{t('backupIntro')}</p>
      <div class="stack">
        <button class="btn" onClick={exportFile} data-export><IconDown />{t('exportFile')}</button>
        <button class="btn" onClick={() => fileRef.current?.click()}><IconUp />{t('importFile')}</button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" class="sr" tabIndex={-1} aria-hidden="true" onChange={onFile} />

      <h3>{t('codeTitle')}</h3>
      <button class="btn quiet" onClick={makeCode} data-make-code>{t('makeCode')}</button>
      {code && (
        <>
          <textarea readOnly value={code} aria-label={t('codeTitle')} data-code />
          <button class="btn quiet" onClick={async () => toast((await copyText(code)) ? t('copied') : t('copyFailed'))}><IconCopy />{t('copy')}</button>
          {qr && <><img class="qr" src={qr} alt="QR" /><p class="muted small">{t('qrHint')}</p></>}
          {tooBig && <p class="warn">{t('qrTooBig', { kb: tooBig })}</p>}
        </>
      )}
      <textarea value={paste} placeholder={t('pasteCode')} aria-label={t('pasteCode')} onInput={(e) => setPaste((e.currentTarget as HTMLTextAreaElement).value)} />
      <button class="btn quiet" disabled={!paste.trim()} onClick={() => ask(() => fromCode(paste))}>{t('restoreCode')}</button>
      {err && <p class="err" role="alert">{err}</p>}

      {pending && (
        <Sheet title={t('backupTitle')} onClose={() => setPending(null)}>
          <p>{t('restoreConfirm')}</p>
          <button class="btn primary block" onClick={async () => { await replaceAll(pending); setPending(null); setPaste(''); toast(t('restored')); }}>{t('ok')}</button>
        </Sheet>
      )}
    </div>
  );
}
