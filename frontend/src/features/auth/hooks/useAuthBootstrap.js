/**
 * =====================================================
 * 🚀 Auth bootstrap hook: checks if user is logged in on app load
 * =====================================================
 *
 * WHY: On page refresh, we need to check if refresh token cookie is still valid.
 *      If yes → restore user session (set token + user in Redux).
 *      If no → mark as unauthenticated so user sees login page.
 *
 * WHEN: Runs once on mount (in AuthBootstrap component).
 *
 * FLOW: Mount → setStatus('bootstrapping') → call refreshTokenApi() → on success: setToken + setUser + setStatus('authenticated')
 *       → on error: clearToken + setStatus('unauthenticated')
 */

import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useMutation } from "@tanstack/react-query";
import { refreshTokenApi, getMeApi } from "../api/authApi.js";
import { setAccessToken, clearAccessToken } from "../../../shared/lib/authTokenStore.js";
import { setUser, setStatus } from "../store/authSlice.js";

export function useAuthBootstrap() {
  const dispatch = useDispatch();

  const bootstrapMutation = useMutation({
    mutationFn: async () => {
      // Step 1: Refresh token (gets new accessToken, sets refresh cookie)
      const refreshData = await refreshTokenApi();
      setAccessToken(refreshData.accessToken);

      // Step 2: Get user profile (refresh-token endpoint doesn't return user)
      const userData = await getMeApi();
      return userData.user;
    },
    onSuccess: (user) => {
      // Bootstrap success: save user and mark as authenticated
      dispatch(setUser(user));
      dispatch(setStatus("authenticated"));
    },
    onError: () => {
      // Refresh failed: no valid session
      clearAccessToken();
      dispatch(setUser(null));
      dispatch(setStatus("unauthenticated"));
    },
  });

  useEffect(() => {
    // Start bootstrap: mark as bootstrapping, then call refresh + getMe
    dispatch(setStatus("bootstrapping"));
    bootstrapMutation.mutate();
  }, []); // Run once on mount

  return {
    isBootstrapping: bootstrapMutation.isPending,
    bootstrapError: bootstrapMutation.error,
  };
}
