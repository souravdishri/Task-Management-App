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




// Notes:

// This `NotificationsDropdown` is a classic notification center. It uses two different queries: one for the "red badge" count and one for the actual list.
// Here is the breakdown of the logic and the properties you asked about:

// 1. The Logic Flow

// * The Badge (`unreadCountQuery`): 
// This runs immediately (`enabled: true`). It shows that little red circle with the number on top of the button so users know they have mail without opening anything.
// * The List (`notificationsQuery`): 
// This is lazy loaded. Notice `enabled: open`. It only starts fetching the actual notification data after you click the button. This saves server bandwidth.

// * Pagination: It uses a `page` state. If there are more than 20 notifications, a "Load more" button appears at the bottom.

// * Auto-Reset: The `useEffect` ensures that every time you close and re-open the dropdown, it starts back at Page 1.

// ------------------------------

// 2. ARIA Properties (Accessibility)
// You'll notice these are slightly different from a standard menu:

// * aria-haspopup="dialog":
// * Meaning: "Clicking this button opens a small sub-window (a dialog)."
//    * Why use it? Unlike a simple menu of links, this popup has complex parts: buttons to "Mark Read," "Delete," and a scrollable list. dialog tells screen readers to treat this as a small interactive window rather than just a list of choices.
// * aria-expanded={open}:
// * Meaning: "Is the notification window currently visible?"
//    * Why use it? It lets a blind user know if the "dialog" successfully appeared after they clicked the button.

// ------------------------------
// 3. Key Component FeaturesThe Red Badge

// {unreadCount ? (
//   <span className="absolute -right-1 -top-1 ... bg-red-600 ...">
//     {unreadCount}
//   </span>
// ) : null}


// * This is positioned absolutely relative to the button.
// * It only renders if unreadCount is greater than 0.

// Mutation Handling
// The component uses three different mutations (markRead, markAllRead, delete).

// * Notice each button has disabled={mutation.isPending}.
// * The Goal: This prevents "Double-Clicking" bugs. If a user clicks "Mark All Read," the button freezes so they can't spam the API while the first request is still traveling.

// Conditional "Load More"

// {hasNextPage ? ( <Button onClick={() => setPage((p) => p + 1)}>Load more</Button> ) : null}


// * This only shows up if the server tells us there is a "Next Page" of data (meta.hasNextPage).

// 4. Summary Table

// | Property | Value | Purpose |
// |---|---|---|
// | enabled: open | Boolean | Only fetches list data when the dropdown is actually visible. |
// | aria-haspopup | "dialog" | Tells screen readers this popup is an interactive window. |
// | relative | CSS Class | Allows the notification list and red badge to be positioned exactly on the button. |


