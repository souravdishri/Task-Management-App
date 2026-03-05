/**
 * Main app layout for authenticated routes: header + sidebar area + content outlet.
 * Used as layout route so child routes render inside the outlet.
 */
import { Outlet } from "react-router-dom";
import { useAppSelector } from "../../../app/hooks/useAppSelector.js";
import { selectUser } from "../../../features/auth/store/authSlice.js";
import { useLogoutMutation } from "../../../features/auth/hooks/useLogoutMutation.js";

export function AppLayout() {
  const user = useAppSelector(selectUser);
  const logoutMutation = useLogoutMutation();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <h1 className="text-xl font-semibold text-gray-800">Task Management App</h1>
          <div className="flex items-center gap-3">
            {user ? (
              <div className="text-right text-sm">
                <p className="font-medium text-gray-800">{user.fullName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {logoutMutation.isPending ? "Logging out…" : "Logout"}
            </button>
          </div>
        </div>
      </header>
      <main className="p-4">
        <Outlet />
      </main>
    </div>
  );
}
