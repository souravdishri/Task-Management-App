import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getTasksApi } from "../api/tasksApi.js";

// here we are creating the `taskKeys` for the tasks query
export const taskKeys = {
  list: (params) => ["tasks", params],
};

// here we are creating the `useTasksQuery` hook
export function useTasksQuery(params) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => getTasksApi(params),
    enabled: Boolean(params?.workspaceId),
    placeholderData: keepPreviousData,
  });
}

// Note:
// - we are using the `keepPreviousData` to keep the previous data in the `cache`
// - we are using the `enabled` to enable the query only if the workspace id is present
// - we are using the `placeholderData` to keep the previous data in the cache
// - we are using the `queryKey` to create the query key for the tasks query
// - we are using the `queryFn` to get the tasks from the api

// `placeholderData: keepPreviousData`
// This is a `User Experience (UX)` trick.
// Without this: 
// - When you switch from Workspace A to Workspace B, the screen would go totally blank or show a "Loading..." spinner immediately.
// With this: 
// - React Query keeps showing the old tasks (from Workspace A) on the screen while it fetches the new tasks in the background.
// The Benefit:
// - It prevents the UI from "flickering" or jumping around. The user sees the old list until the new one is ready to swap in.

