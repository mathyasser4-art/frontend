import { useEffect } from 'react';

const RETRY_MS = 15 * 1000;

/** Keeps the screen of a phone or tablet on while `isNeeded` is true. */
const useWakeLock = (isNeeded) => {
  useEffect(() => {
    if (!isNeeded || !('wakeLock' in navigator)) return undefined;
    let lock = null;
    let isStopped = false;

    const request = async () => {
      if (lock || isStopped || document.visibilityState !== 'visible') return;
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (isStopped) {
          granted.release().catch(() => {});
          return;
        }
        lock = granted;
        granted.addEventListener('release', () => {
          lock = null;
        });
      } catch (error) {
        // Low battery, or the browser wants a tap first: tried again below
      }
    };

    request();
    const timer = setInterval(request, RETRY_MS);
    document.addEventListener('visibilitychange', request);
    document.addEventListener('pointerdown', request);
    return () => {
      isStopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', request);
      document.removeEventListener('pointerdown', request);
      if (lock) lock.release().catch(() => {});
    };
  }, [isNeeded]);
};

export default useWakeLock;
