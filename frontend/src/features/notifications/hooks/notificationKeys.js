export const notificationKeys = {
  unreadCount: (workspaceId) => ["notifications", "unread", workspaceId ?? ""],
  list: (workspaceId, isRead, page, limit) => [
    "notifications",
    "list",
    workspaceId ?? "",
    isRead ?? "",
    page,
    limit,
  ],
};

