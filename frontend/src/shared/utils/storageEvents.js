/**
 * Cross-tab session signaling.
 *
 * WHY: access token is in-memory (per tab). If user logs out in one tab, other tabs won't
 *      instantly know. We broadcast a logout event using localStorage so all tabs can react.
 */

const LOGOUT_KEY = "tma.logout";

export function broadcastLogout() {
  try {
    localStorage.setItem(LOGOUT_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function onLogoutBroadcast(callback) {
  function handler(e) {
    if (e.key === LOGOUT_KEY) callback();
  }
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

