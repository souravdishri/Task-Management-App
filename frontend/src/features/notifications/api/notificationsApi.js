import { axiosClient } from "../../../shared/lib/axiosClient.js";

/**
 * Backend routes (base: /api/v1/notifications):
 * - GET    /            ?workspaceId=&isRead=&page=&limit=
 * - GET    /unread-count?workspaceId=
 * - PATCH  /:notificationId/read
 * - PATCH  /read-all     ?workspaceId=
 * - DELETE /:notificationId
 */

export async function getMyNotificationsApi({ workspaceId, isRead, page = 1, limit = 20 }) {
  const params = { page, limit };
  if (workspaceId) params.workspaceId = workspaceId;
  if (isRead !== undefined) params.isRead = isRead;

  const res = await axiosClient.get("/api/v1/notifications", { params });
  return {
    notifications: res.data.data.notifications ?? [],
    meta: res.data.meta ?? null,
  };
}

export async function getUnreadNotificationCountApi({ workspaceId } = {}) {
  const params = {};
  if (workspaceId) params.workspaceId = workspaceId;

  const res = await axiosClient.get("/api/v1/notifications/unread-count", { params });
  return { count: res.data.data.count ?? 0 };
}

export async function markNotificationAsReadApi(notificationId) {
  const res = await axiosClient.patch(`/api/v1/notifications/${notificationId}/read`, {});
  return { notification: res.data.data.notification ?? null };
}

export async function markAllNotificationsAsReadApi({ workspaceId } = {}) {
  const params = {};
  if (workspaceId) params.workspaceId = workspaceId;

  const res = await axiosClient.patch("/api/v1/notifications/read-all", {}, { params });
  return { modifiedCount: res.data.data.modifiedCount ?? 0 };
}

export async function deleteNotificationApi(notificationId) {
  await axiosClient.delete(`/api/v1/notifications/${notificationId}`);
  return { ok: true };
}

