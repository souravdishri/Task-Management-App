/**
 * =====================================================
 * 🔐 Auth API functions: login, register, refresh, logout, getMe
 * =====================================================
 *
 * WHY: Centralized API calls for auth. Uses axiosClient so all requests get baseURL, credentials, error normalization.
 *
 * WHEN: Called from TanStack Query hooks (useMutation, useQuery) in components.
 *
 * FLOW: Component calls mutation → mutationFn calls these functions → axiosClient → backend → normalized response/error
 */

import { axiosClient } from "../../../shared/lib/axiosClient.js";

/**
 * Login: POST /api/v1/auth/login
 * Backend returns: { success, data: { user, accessToken }, message }
 * Backend also sets refreshToken cookie (httpOnly)
 *
 * @param {Object} credentials - { identifier: string (email/username), password: string }
 * @returns {Promise<{ user: Object, accessToken: string }>}
 */
export async function loginApi(credentials) {
  const res = await axiosClient.post("/api/v1/auth/login", credentials);
  return {
    user: res.data.data.user,
    accessToken: res.data.data.accessToken,
  };
}

/**
 * Register: POST /api/v1/auth/register
 * Backend returns: { success, data: { user, accessToken }, message }
 * Backend also sets refreshToken cookie (httpOnly)
 *
 * @param {Object} userData - { fullName, email, username, password }
 * @returns {Promise<{ user: Object, accessToken: string }>}
 */
export async function registerApi(userData) {
  const res = await axiosClient.post("/api/v1/auth/register", userData);
  return {
    user: res.data.data.user,
    accessToken: res.data.data.accessToken,
  };
}

/**
 * Refresh access token: POST /api/v1/auth/refresh-token
 * Backend reads refreshToken from cookie, returns new accessToken
 * Backend also sets new refreshToken cookie
 *
 * @returns {Promise<{ accessToken: string, user?: Object }>}
 */
export async function refreshTokenApi() {
  const res = await axiosClient.post("/api/v1/auth/refresh-token", {});
  return {
    accessToken: res.data.data.accessToken,
    user: res.data.data.user || null,
  };
}

/**
 * Get current user: GET /api/v1/auth/me
 * Requires valid access token in Authorization header
 *
 * @returns {Promise<{ user: Object }>}
 */
export async function getMeApi() {
  const res = await axiosClient.get("/api/v1/auth/me");
  return {
    user: res.data.data.user,
  };
}

/**
 * Logout: POST /api/v1/auth/logout
 * Backend clears refreshToken from DB and cookies
 * Requires valid access token
 *
 * @returns {Promise<void>}
 */
export async function logoutApi() {
  await axiosClient.post("/api/v1/auth/logout", {});
}
