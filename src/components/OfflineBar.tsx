import { useEffect, useState } from 'react';

/** A thin bar when the phone loses signal: pets can't update without live data. */
export function OfflineBar() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="offline-bar">
      <span className="dot" style={{ background: 'var(--alarm)' }} aria-hidden="true" />
      You're offline. Pets will wake up with fresh data when you're back.
    </div>
  );
}
