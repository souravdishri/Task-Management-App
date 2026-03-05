/**
 * =====================================================
 * 🛡️ Protected route wrapper: redirects to login if not authenticated
 * =====================================================
 *
 * WHY: Some routes (like /app/*) require authentication. This component checks auth status
 *      and redirects to login if user is not authenticated.
 *
 * WHEN: Wrap any route component that requires auth: <Route path="/app/tasks" element={<ProtectedRoute><TasksPage /></ProtectedRoute>} />
 *
 * FLOW: Check selectIsAuthenticated → if false: redirect to /auth/login → if true: render children
 */

import { Navigate } from "react-router-dom";
import { useAppSelector } from "../../../app/hooks/useAppSelector.js";
import { selectIsAuthenticated } from "../../../features/auth/store/authSlice.js";

export function ProtectedRoute({ children }) {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  return children;
}
