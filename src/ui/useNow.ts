import { useEffect, useState } from 'preact/hooks';

/** Current time, refreshed every minute so the card flips to बेलुका at 2 pm and the day rolls at midnight. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    const vis = () => { if (!document.hidden) setNow(new Date()); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return now;
}
