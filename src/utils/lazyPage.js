import { lazy } from 'react';
import { safeSessionStorage } from './safeStorage';

/**
 * React.lazy for pages, made for bad mobile connections and for tabs that were
 * open while a new version of the site went live: the download is tried again a
 * few times, and as a last resort the page is reloaded once.
 */

const RELOAD_FLAG = 'chunk_reload_attempted';
const TRIES = 4;

const isDownloadError = (error) =>
  /loading chunk|failed to fetch|load failed|dynamically imported module|unexpected token|loading css chunk/i.test(
    String(error?.message || error),
  );

const wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const lazyPage = (importPage) =>
  lazy(async () => {
    for (let attempt = 1; ; attempt++) {
      try {
        const page = await importPage();
        safeSessionStorage.removeItem(RELOAD_FLAG);
        return page;
      } catch (error) {
        if (!isDownloadError(error)) throw error;
        if (attempt < TRIES) {
          await wait(500 * 2 ** (attempt - 1)); // 0.5 s, 1 s, 2 s
        } else if (safeSessionStorage.getItem(RELOAD_FLAG)) {
          throw error;
        } else {
          safeSessionStorage.setItem(RELOAD_FLAG, 'true');
          const { origin, pathname } = window.location;
          window.location.href = `${origin}${pathname}?cb=${Date.now()}`;
          return new Promise(() => {}); // nothing is shown while the page reloads
        }
      }
    }
  });

export default lazyPage;
