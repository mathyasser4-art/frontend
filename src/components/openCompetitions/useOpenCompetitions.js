import { useCallback, useEffect, useState } from 'react';
import { getOpenCompetitions } from '../../api/competition/competition.api';
import { useLiveStatus } from '../../realtime/useLive';

const REFRESH_MS = { live: 60 * 1000, alone: 15 * 1000 };

/** The competitions a student can join or go back to. Null until known. */
const useOpenCompetitions = () => {
  const [competitions, setCompetitions] = useState(null);
  const isLive = useLiveStatus();

  const refresh = useCallback(async () => {
    if (document.visibilityState === 'hidden') return;
    const result = await getOpenCompetitions();
    if (result.message !== 'success') return;
    // First the one that is already running without the student
    setCompetitions([...result.running, ...result.lobbies]);
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, isLive ? REFRESH_MS.live : REFRESH_MS.alone);
    window.addEventListener('competitions-changed', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('competitions-changed', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [isLive, refresh]);

  return competitions;
};

export default useOpenCompetitions;
