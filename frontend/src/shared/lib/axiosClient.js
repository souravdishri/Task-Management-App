/**
 * =====================================================
 * 🌐 Axios instance: baseURL, auth header, error normalization, refresh on 401
 * =====================================================
 *
 * WHY: Single HTTP client so every request gets the same base URL, credentials (cookies),
 *      Authorization header from in-memory token, and normalized errors.
 *
 * WHEN: All TanStack Query API calls use this client (e.g. axiosClient.get('/api/v1/tasks')).
 *
 * FLOW:
 *   Request  → interceptor adds Authorization: Bearer <token> if present
 *   Response (error) → if 401 and not auth endpoint → try refresh once (queue concurrent 401s)
 *                    → on refresh success: retry original request(s)
 *                    → on refresh fail: clear token, call onSessionExpired(), reject
 *   Any error → normalize with errorUtils.normalizeError → reject(normalized)
 */

import axios from "axios";
import { config } from "../../config/config.js";
import {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
} from "./authTokenStore.js";
import { normalizeError } from "../utils/errorUtils.js";

// Base URL for all API requests (e.g. http://localhost:8000)
const baseURL = config.api.baseURL?.replace(/\/$/, "") ?? "";

/**
 * Called when refresh fails (e.g. refresh token expired). App sets this to dispatch logout and redirect.
 * @type {() => void}
 */
let onSessionExpired = () => { };

/**
 * Call once from AppProviders to wire logout + redirect when session is lost.
 * @param {() => void} fn
 */
export function setSessionExpiredHandler(fn) {
  onSessionExpired = typeof fn === "function" ? fn : () => { };
}

/** Paths that must not trigger refresh (we use them to get or refresh the token). */
const AUTH_PATHS = [
  "/api/v1/auth/login",
  "/api/v1/auth/register",
  "/api/v1/auth/refresh-token",
];

function isAuthRequest(url) {
  if (!url) return false;
  const path = url.replace(baseURL, "").split("?")[0];
  return AUTH_PATHS.some((p) => path === p || path.endsWith(p));
}

/** Single in-flight refresh promise so multiple 401s don't trigger multiple refresh calls. */
let refreshPromise = null;

/**
 * Call POST /api/v1/auth/refresh-token. Cookie (refresh token) is sent automatically with credentials.
 * @returns {Promise<string>} New access token
 */
function doRefresh() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = axios
    .post(`${baseURL}/api/v1/auth/refresh-token`, {}, { withCredentials: true })
    .then((res) => {
      const token = res?.data?.data?.accessToken ?? res?.data?.accessToken;
      if (!token) throw new Error("No access token in refresh response");
      setAccessToken(token);
      return token;
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

const axiosClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// Request: attach access token from memory
axiosClient.interceptors.request.use(
  (req) => {
    const token = getAccessToken();
    if (token) req.headers.Authorization = `Bearer ${token}`;
    return req;
  },
  (err) => Promise.reject(normalizeError(err)),
);

// Response: normalize errors; on 401 try refresh once and retry
axiosClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const normalized = normalizeError(err);
    const status = err?.response?.status;
    const url = err?.config?.url ?? err?.config?.baseURL;

    if (status !== 401 || isAuthRequest(url)) {
      return Promise.reject(normalized);
    }

    try {
      await doRefresh();
      const token = getAccessToken();
      if (token && err.config) {
        err.config.headers = err.config.headers || {};
        err.config.headers.Authorization = `Bearer ${token}`;
        return axiosClient.request(err.config);
      }
    } catch (_) {
      clearAccessToken();
      onSessionExpired();
    }

    return Promise.reject(normalized);
  },
);

export { axiosClient };
