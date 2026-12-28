import { clearUserSession, safeLocalStorage } from './safeStorage';

const KEY = 'post_login_redirect';
const VALID_MS = 6 * 60 * 60 * 1000;
/** Only pages of the site that make sense for a student who followed a link. */
const ALLOWED = /^\/student\/competition\/[a-zA-Z0-9]+$/;

/** Remembers the page, so the student comes back to it after logging in. */
export const rememberPage = (path = window.location.pathname) =>
  safeLocalStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));

/** The page to go to after login, once. Null when there is none. */
export const takeRememberedPage = () => {
  try {
    const saved = JSON.parse(safeLocalStorage.getItem(KEY) || 'null');
    safeLocalStorage.removeItem(KEY);
    const isFresh = saved?.at && Date.now() - saved.at < VALID_MS;
    return isFresh && ALLOWED.test(saved.path) ? saved.path : null;
  } catch (error) {
    return null;
  }
};

/** The login is not valid any more: log in again and come straight back. */
export const goToLoginAndBack = () => {
  rememberPage();
  clearUserSession();
  window.location.href = '/auth/login';
};
