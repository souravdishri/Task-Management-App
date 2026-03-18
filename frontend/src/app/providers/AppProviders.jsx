/**
 * =====================================================
 * 🧩 App providers: Redux, TanStack Query, Router, Toaster, session-expired handler
 * =====================================================
 *
 * WHY: One place to wrap the app with all context providers and side-effect wiring.
 *
 * WHEN: Rendered once in main.jsx around the app. Session-expired handler is set when
 *       the component that has access to dispatch + navigate mounts.
 *
 * FLOW: User hits 401 → axios refresh fails → onSessionExpired() → dispatch logout,
 *       queryClient.clear(), redirect to /auth/login.
 */

import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { store } from "../store/store.js";
import { queryClient } from "../../shared/lib/queryClient.js";
import { setSessionExpiredHandler } from "../../shared/lib/axiosClient.js";
import { logout } from "../../features/auth/store/authSlice.js";
import { AuthBootstrap } from "../components/AuthBootstrap.jsx";
import { onLogoutBroadcast } from "../../shared/utils/storageEvents.js";

/**
 * Sets the global "session expired" callback so axios can trigger logout + redirect when refresh fails.
 * Must run inside Provider and BrowserRouter so we have dispatch and navigate.
 */
function SessionExpiredHandler({ children }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    setSessionExpiredHandler(() => {
      dispatch(logout());
      queryClient.clear();
      navigate("/auth/login", { replace: true });
    });
  }, [dispatch, navigate]);

  useEffect(() => {
    // If another tab logs out, clear this tab too.
    return onLogoutBroadcast(() => {
      dispatch(logout());
      queryClient.clear();
      navigate("/auth/login", { replace: true });
    });
  }, [dispatch, navigate]);

  return children;
}

export function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <SessionExpiredHandler>
            <Toaster position="top-right" />
            <AuthBootstrap>{children}</AuthBootstrap>
          </SessionExpiredHandler>
        </BrowserRouter>
      </QueryClientProvider>
    </Provider>
  );
}
