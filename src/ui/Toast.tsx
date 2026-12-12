import { useEffect, useState } from 'preact/hooks';

let push: (msg: string) => void = () => {};
export const toast = (msg: string) => push(msg);

export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    push = (m) => { setMsg(m); clearTimeout(timer); timer = setTimeout(() => setMsg(null), 2600); };
    return () => clearTimeout(timer);
  }, []);
  return msg ? <div class="toast" role="status" aria-live="polite">{msg}</div> : <div class="sr" role="status" aria-live="polite" />;
}
