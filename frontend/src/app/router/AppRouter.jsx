/**
 * =====================================================
 * 🛣️ Root router: public routes, protected app routes, redirects
 * =====================================================
 *
 * WHY: Single place for all route definitions. Layout route wraps /app so we get header + outlet.
 *      ProtectedRoute ensures only authenticated users can access /app/* routes.
 *      PublicRoute redirects authenticated users away from login/register.
 *
 * WHEN: Rendered inside AppProviders (after BrowserRouter and AuthBootstrap).
 *
 * FLOW: / → redirect to /app/tasks (if authenticated) or /auth/login (if not)
 *       /auth/login → PublicRoute (redirects to /app/tasks if already logged in)
 *       /app/* → ProtectedRoute + AppLayout (redirects to /auth/login if not authenticated)
 */

import { Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "../../shared/components/layout/AppLayout.jsx";
import { ProtectedRoute } from "../../shared/components/routing/ProtectedRoute.jsx";
import { PublicRoute } from "../../shared/components/routing/PublicRoute.jsx";
import { LoginPage } from "../../features/auth/pages/LoginPage.jsx";
import { RegisterPage } from "../../features/auth/pages/RegisterPage.jsx";
import { TasksPage } from "../../features/tasks/pages/TasksPage.jsx";
import { TaskDetailsPage } from "../../features/tasks/pages/TaskDetailsPage.jsx";
import { WorkspaceSettingsPage } from "../../features/workspace/pages/WorkspaceSettingsPage.jsx";
import { useAppSelector } from "../hooks/useAppSelector.js";
import { selectIsAuthenticated } from "../../features/auth/store/authSlice.js";

export function AppRouter() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  return (
    <Routes>
      {/* Root redirect: go to app if authenticated, login if not */}
      <Route
        path="/"
        element={<Navigate to={isAuthenticated ? "/app/tasks" : "/auth/login"} replace />}
      />

      {/* Public routes: login, register (redirect to app if already logged in) */}
      <Route
        path="/auth/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/auth/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />

      {/* Protected app routes: require authentication */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/:taskId" element={<TaskDetailsPage />} />
        <Route path="workspaces/:workspaceId/settings" element={<WorkspaceSettingsPage />} />
        <Route index element={<Navigate to="tasks" replace />} />
      </Route>

      {/* Catch-all: redirect to root */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
