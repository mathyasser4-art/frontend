import { safeLocalStorage } from './safeStorage';

/** The person using this browser, as saved at login. */

const read = (key) => {
  const value = safeLocalStorage.getItem(key);
  return value && value !== 'null' && value !== 'undefined' ? value : '';
};

/** The server expects this in front of the login token. */
const TOKEN_PREFIX = 'pracYas09';

export const getToken = () => read('O_authWEB');
export const getAuthHeader = () => `${TOKEN_PREFIX}${getToken()}`;
export const getUserId = () => read('pp_id');
export const getUserName = () => read('pp_name');
export const getRole = () => read('auth_role');
export const getSchoolName = () => read('school_name');
