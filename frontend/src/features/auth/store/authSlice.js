/**
 * =====================================================
 * 🔐 Auth slice (Redux): user identity and auth status
 * =====================================================
 *
 * WHY: Client state for "who is logged in" and "are we still bootstrapping".
 *      Token lives in authTokenStore (memory); we only store user + status here.
 *
 * WHEN: Set on login/refresh success; cleared on logout. Status 'bootstrapping' during app init refresh.
 *
 * FLOW: Login success → setUser(user), setStatus('authenticated')
 *       Bootstrap start → setStatus('bootstrapping')
 *       Bootstrap success → setUser(user), setStatus('authenticated')
 *       Logout / refresh failed → setUser(null), setStatus('unauthenticated')
 */

import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  status: "idle", // 'idle' | 'bootstrapping' | 'authenticated' | 'unauthenticated'
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload ?? null;
    },
    setStatus(state, action) {
      const s = action.payload;
      if (["idle", "bootstrapping", "authenticated", "unauthenticated"].includes(s)) {
        state.status = s;
      }
    },
    logout(state) {
      state.user = null;
      state.status = "unauthenticated";
    },
  },
});

export const { setUser, setStatus, logout } = authSlice.actions;
export default authSlice.reducer;

// Selectors
export const selectUser = (state) => state.auth.user;
export const selectAuthStatus = (state) => state.auth.status;
export const selectIsAuthenticated = (state) => state.auth.status === "authenticated";
export const selectIsBootstrapping = (state) => state.auth.status === "bootstrapping";
