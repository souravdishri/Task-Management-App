import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  markNotificationAsReadApi,
  markAllNotificationsAsReadApi,
  deleteNotificationApi,
} from "../api/notificationsApi.js";
import { notificationKeys } from "./notificationKeys.js";

export function useMarkNotificationReadMutation({ workspaceId } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notificationId) => markNotificationAsReadApi(notificationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.unreadCount(workspaceId), exact: false });
      qc.invalidateQueries({ queryKey: notificationKeys.list(workspaceId, false, 1, 20), exact: false });
    },
  });
}

export function useMarkAllNotificationsReadMutation({ workspaceId } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsAsReadApi({ workspaceId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.unreadCount(workspaceId), exact: false });
      qc.invalidateQueries({ queryKey: notificationKeys.list(workspaceId, false, 1, 20), exact: false });
      qc.invalidateQueries({ queryKey: notificationKeys.list(workspaceId, true, 1, 20), exact: false });
    },
  });
}

export function useDeleteNotificationMutation({ workspaceId } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notificationId) => deleteNotificationApi(notificationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.unreadCount(workspaceId), exact: false });
      qc.invalidateQueries({ queryKey: ["notifications"], exact: false });
    },
  });
}

