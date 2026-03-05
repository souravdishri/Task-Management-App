/**
 * =====================================================
 * 🔄 Auth bootstrap component: runs bootstrap on mount, shows loading while checking session
 * =====================================================
 *
 * WHY: We need to know if user is logged in before rendering routes. This component runs bootstrap
 *      and shows a loading state until we know the auth status.
 *
 * WHEN: Rendered once in AppProviders, wraps the entire app.
 *
 * FLOW: Mount → useAuthBootstrap() → calls refreshTokenApi → updates Redux status
 *       → Once status is not 'bootstrapping', render children (router can then decide public/protected routes)
 */

import { useAuthBootstrap } from "../../features/auth/hooks/useAuthBootstrap.js";
import { useAppSelector } from "../hooks/useAppSelector.js";
import { selectIsBootstrapping } from "../../features/auth/store/authSlice.js";

export function AuthBootstrap({ children }) {
  useAuthBootstrap();
  const isBootstrapping = useAppSelector(selectIsBootstrapping);

  // Show loading screen while checking if user is logged in
  if (isBootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Bootstrap complete: render app (router will handle public/protected routes)
  return children;
}
