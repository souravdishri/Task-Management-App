/**
 * =====================================================
 * 🔐 In-memory access token store
 * =====================================================
 *
 * WHY: Access token in memory only (not localStorage/cookie) reduces XSS risk.
 *      Refresh token stays in httpOnly cookie; we never read it in JS.
 *
 * WHEN: Set on login/refresh success; read by axios request interceptor; clear on logout/refresh failure.
 *
 * FLOW: Login → backend returns accessToken in JSON → we setAccessToken(token)
 *       Every API request → getAccessToken() → axios adds Authorization header
 *       Logout or 401 after failed refresh → clearAccessToken()
 */

let accessToken = null;

/**
 * Store the access token (e.g. after login or refresh).
 * @param {string | null} token - JWT access token
 */
export function setAccessToken(token) {
  accessToken = token ?? null;
}

/**
 * Read the current access token. Used by axios interceptor.
 * @returns {string | null}
 */
export function getAccessToken() {
  return accessToken;
}

/**
 * Clear the token (logout or session invalid).
 */
export function clearAccessToken() {
  accessToken = null;
}
