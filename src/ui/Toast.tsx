import { useEffect, useState } from 'preact/hooks';

export interface ToastAction { label: string; run: () => void }
interface Msg { text: string; action?: ToastAction }

let push: (m: Msg) => void = () => {};
export const toast = (text: string, action?: ToastAction) => push({ text, action });

export function ToastHost() {
  const [msg, setMsg] = useState<Msg | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    push = (m) => { setMsg(m); clearTimeout(timer); timer = setTimeout(() => setMsg(null), m.action ? 6000 : 2600); };
    return () => clearTimeout(timer);
  }, []);
  if (!msg) return <div class="sr" role="status" aria-live="polite" />;
  return (
    <div class="toast" role="status" aria-live="polite">
      <span>{msg.text}</span>
      {msg.action && <button class="toast-act" onClick={() => { msg.action!.run(); setMsg(null); }}>{msg.action.label}</button>}
    </div>
  );
}
