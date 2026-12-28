import API_BASE_URL from '../config/api.config';
import { getAuthHeader } from '../utils/session';

const TIMEOUT_MS = 15 * 1000;

/**
 * Calls the server and always resolves to an object with a `message`:
 * "success", or a sentence to show. `error` is true when the server could not
 * be reached or did not answer properly, so it makes sense to try again.
 */
export const apiRequest = async (path, { method = 'GET', body } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', authrization: getAuthHeader() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const { status } = response;
    try {
      const data = await response.json();
      return { ...data, httpStatus: status, error: status >= 500 || status === 429 };
    } catch (error) {
      return { message: `Unexpected server response (${status})`, error: true, httpStatus: status };
    }
  } catch (error) {
    return {
      message: 'Network request failed. Please check your connection.',
      code: 'OFFLINE',
      error: true,
    };
  } finally {
    clearTimeout(timer);
  }
};
