import { useEffect } from 'react';
import API_BASE_URL from '../config/api.config';
import { safeLocalStorage } from './safeStorage';

const FIRST_MS = 5 * 1000; // the page itself loads first
const EVERY_MS = 30 * 1000;
const SESSION_KEY = 'site_session_id';

const sessionId = () => {
  let id = safeLocalStorage.getItem(SESSION_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    safeLocalStorage.setItem(SESSION_KEY, id);
  }
  return id;
};

const sendHeartbeat = () => {
  if (document.visibilityState === 'hidden') return;
  const read = (key) => safeLocalStorage.getItem(key);
  fetch(`${API_BASE_URL}/heartbeat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: sessionId(),
      userId: read('pp_id') || null,
      role: read('auth_role') || 'Visitor',
      userName: read('pp_name') || 'Anonymous',
      schoolId: read('school_id') || read('created_by') || null,
    }),
  }).catch(() => {
    // Only used to count visitors: the next one comes in 30 seconds
  });
};

/** Tells the server that somebody is here, for the school's live dashboard. */
const useHeartbeat = () => {
  useEffect(() => {
    const first = setTimeout(sendHeartbeat, FIRST_MS);
    const timer = setInterval(sendHeartbeat, EVERY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
};

export default useHeartbeat;
