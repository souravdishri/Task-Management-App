import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getMyNotificationsApi, getUnreadNotificationCountApi } from "../api/notificationsApi.js";
import { notificationKeys } from "./notificationKeys.js";

export function useUnreadNotificationsQuery({ workspaceId, enabled = true } = {}) {
  return useQuery({
    queryKey: notificationKeys.unreadCount(workspaceId),
    queryFn: () => getUnreadNotificationCountApi({ workspaceId }),
    enabled,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useNotificationsQuery({ workspaceId, isRead = false, page = 1, limit = 20, enabled = true }) {
  return useQuery({
    queryKey: notificationKeys.list(workspaceId, isRead, page, limit),
    queryFn: () => getMyNotificationsApi({ workspaceId, isRead, page, limit }),
    enabled,
    placeholderData: keepPreviousData,
  });
}

