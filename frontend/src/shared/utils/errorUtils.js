/**
 * =====================================================
 * 🛡️ Error normalization & global error handling
 * =====================================================
 *
 * WHY: Backend sends ApiError JSON (statusCode, message, errors[]).
 *      We normalize once so all React/Query code sees one shape.
 *
 * WHEN: Axios response interceptor calls normalizeError on every failed request.
 *       TanStack Query defaultOptions.onError calls handleGlobalError.
 *
 * FLOW: Failed API call → Axios rejects → interceptor normalizes → Promise.reject(normalized)
 *       → mutation/query onError receives normalized error → handleGlobalError or local UI.
 */

import { toast } from "react-hot-toast";

/**
 * Normalize any axios error into a consistent shape for the rest of the app.
 * Backend contract: ApiError.toJSON() = { success, status, statusCode, message, errors?, timestamp }
 *
 * @param {import('axios').AxiosError} axiosError - The error from axios (may have response.data from our backend)
 * @returns {NormalizedError} Same shape everywhere: message, status, fieldErrors, raw
 */
export function normalizeError(axiosError) {
  const res = axiosError?.response;

  // No response = network error, timeout, or CORS
  if (!res?.data) {
    const message =
      axiosError?.code === "ECONNABORTED"
        ? "Request timed out. Please try again."
        : axiosError?.message || "Network error. Please check your connection.";

    return {
      message,
      status: undefined,
      fieldErrors: {},
      raw: null,
    };
  }

  const backend = res.data;

  // Build fieldErrors map from backend.errors[] (each item: { field?, message })
  const fieldErrors = {};
  if (Array.isArray(backend.errors)) {
    for (const e of backend.errors) {
      const field = e.field ?? "form";
      const msg = e.message ?? backend.message ?? "Validation error";
      if (field && msg) fieldErrors[field] = msg;
    }
  }

  return {
    message: backend.message || res.statusText || "Something went wrong",
    status: backend.statusCode ?? res.status,
    fieldErrors,
    raw: backend,
  };
}

/**
 * Global error handler: decides how to surface errors to the user.
 * Called from TanStack Query defaultOptions.queries.onError / mutations.onError.
 *
 * - 401: Don't toast here; axios refresh / auth logout will handle it.
 * - Field errors: Let the form component show them (we don't toast every field error globally).
 * - Everything else: Show a single toast with the message.
 *
 * @param {NormalizedError} error - From normalizeError()
 */
export function handleGlobalError(error) {
  if (!error?.message) return;

  const hasFieldErrors = error.fieldErrors && Object.keys(error.fieldErrors).length > 0;

  // Auth errors: handled by axios interceptor (refresh or logout). No global toast.
  if (error.status === 401) return;

  // Validation/field errors: prefer inline form display; skip global toast to avoid duplicate messages
  if (hasFieldErrors) return;

  toast.error(error.message);
}
