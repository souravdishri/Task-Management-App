/**
 * =====================================================
 * 🌐 Public route wrapper: redirects to app if already authenticated
 * =====================================================
 *
 * WHY: Login/register pages shouldn't be accessible if user is already logged in.
 *      Redirect them to the app instead.
 *
 * WHEN: Wrap public routes like login: <Route path="/auth/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
 *
 * FLOW: Check selectIsAuthenticated → if true: redirect to /app/tasks → if false: render children
 */

import { Navigate } from "react-router-dom";
import { useAppSelector } from "../../../app/hooks/useAppSelector.js";
import { selectIsAuthenticated } from "../../../features/auth/store/authSlice.js";

export function PublicRoute({ children }) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  if (isAuthenticated) {
    return <Navigate to="/app/tasks" replace />;
  }

  return children;
}
