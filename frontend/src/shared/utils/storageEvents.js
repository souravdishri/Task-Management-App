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

// Notes:
// 1. `broadcastLogout()` (The "Sender")
// localStorage.setItem(LOGOUT_KEY, String(Date.now()));

// What it does: 
// It writes the current timestamp to a specific key (`tma.logout`) in `localStorage`.
// The Trick: 
// Even if you don't care about the timestamp, `updating` a value in `localStorage` triggers a "storage event" in every other open tab of the same website.

// 2. `onLogoutBroadcast(callback)` (The "Receiver")
// window.addEventListener("storage", handler);

// The `storage` Event: 
// This is a built-in browser power. It only fires in `other tabs` when `localStorage` changes.
// The Check: 
// It looks at `e.key`. If the key is `tma.logout`, it knows a logout happened elsewhere.
// The Action: 
// It runs the `callback()` (which usually redirects the user to the Login page or clears their local data).
// The Cleanup: 
// It returns a function to `removeEventListener`, which prevents memory leaks when the component unmounts.

// Simple Analogy:
// Imagine 5 people in 5 different rooms (tabs). They can't see each other.
// Broadcast: Person in Room 1 flips a light switch in the hallway (`localStorage`).
// Listener: People in Rooms 2-5 are watching the gap under their doors.
// Action: They see the light flash, they know it's time to "leave the building" (Log out).

// Syntax Breakdown:
// `String(Date.now())`: 
// We use a timestamp because localStorage only triggers an event if the value `actually changes`. Using a new timestamp every time ensures the "signal" is always sent.
// `return () => ...`: 
// This is standard React-friendly syntax for cleaning up listeners so you don't have 100 listeners running if the user navigates around.


