import { useEffect, useMemo, useState } from "react";
import { useUnreadNotificationsQuery, useNotificationsQuery } from "../hooks/useNotificationsQuery.js";
import { useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation, useDeleteNotificationMutation } from "../hooks/useNotificationMutations.js";
import { Button } from "../../../shared/components/ui/button.jsx";

function formatTime(isoOrDate) {
  try {
    const d = isoOrDate ? new Date(isoOrDate) : null;
    if (!d) return "";
    return d.toLocaleString();
  } catch {
    return "";
  }
}

export function NotificationsDropdown() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 20;

  // We keep notifications global (no workspace filtering) to avoid needing shared workspace state.
  const workspaceId = undefined;

  const unreadCountQuery = useUnreadNotificationsQuery({ workspaceId, enabled: true });
  const notificationsQuery = useNotificationsQuery({
    workspaceId,
    isRead: false,
    page,
    limit,
    enabled: open,
  });

  const markReadMutation = useMarkNotificationReadMutation({ workspaceId });
  const markAllReadMutation = useMarkAllNotificationsReadMutation({ workspaceId });
  const deleteMutation = useDeleteNotificationMutation({ workspaceId });

  const notifications = notificationsQuery.data?.notifications ?? [];
  const meta = notificationsQuery.data?.meta ?? null;
  const hasNextPage = Boolean(meta?.hasNextPage);

  // Reset pagination whenever opening the dropdown
  useEffect(() => {
    if (open) setPage(1);
  }, [open]);

  const unreadCount = unreadCountQuery.data?.count ?? 0;

  return (
    <div className="relative">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        Notifications
      </Button>
      {unreadCount ? (
        <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
          {unreadCount}
        </span>
      ) : null}

      {open ? (
        <div className="absolute right-0 z-20 mt-2 w-[360px] overflow-hidden rounded-lg border bg-white shadow-lg">
          <div className="flex items-center justify-between gap-3 border-b px-3 py-2">
            <p className="text-sm font-semibold text-gray-800">Unread notifications</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="text-xs"
              disabled={markAllReadMutation.isPending || unreadCount === 0}
              onClick={() => markAllReadMutation.mutate()}
            >
              {markAllReadMutation.isPending ? "Marking…" : "Mark all read"}
            </Button>
          </div>

          <div className="max-h-[420px] overflow-auto px-3 py-2">
            {notificationsQuery.isLoading ? <p className="text-sm text-gray-600">Loading…</p> : null}

            {notificationsQuery.isError ? (
              <p className="text-sm text-red-600">
                {notificationsQuery.error?.message || "Failed to load notifications"}
              </p>
            ) : null}

            {!notificationsQuery.isLoading && !notificationsQuery.isError ? (
              notifications.length ? (
                <ul className="space-y-2">
                  {notifications.map((n) => (
                    <li key={n._id} className="rounded-md border border-gray-100 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-800">{n.message}</p>
                          <p className="mt-1 text-xs text-gray-500">
                            {n.workspace?.name ? `${n.workspace.name} • ` : ""}
                            {formatTime(n.createdAt)}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="text-xs"
                            disabled={markReadMutation.isPending}
                            onClick={() => markReadMutation.mutate(n._id)}
                          >
                            Mark read
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="text-xs"
                            disabled={deleteMutation.isPending}
                            onClick={() => deleteMutation.mutate(n._id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-600">No unread notifications.</p>
              )
            ) : null}
          </div>

          {hasNextPage ? (
            <div className="border-t px-3 py-2">
              <Button
                type="button"
                className="w-full"
                disabled={notificationsQuery.isLoading}
                onClick={() => setPage((p) => p + 1)}
              >
                Load more
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

