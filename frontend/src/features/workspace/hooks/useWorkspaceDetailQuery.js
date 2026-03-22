import { useQuery } from "@tanstack/react-query";
import { getWorkspaceByIdApi } from "../api/workspacesApi.js";
import { workspaceKeys } from "./workspaceKeys.js";

export function useWorkspaceDetailQuery(workspaceId) {
  return useQuery({
    queryKey: workspaceKeys.detail(workspaceId),
    queryFn: () => getWorkspaceByIdApi(workspaceId),
    enabled: Boolean(workspaceId),
  });
}



// Notes:
// A callback is a `function definition` passed as an `argument` to `another function` to be `executed later`. 
// In the context of useQuery
// the `queryFn` is a callback because it allows the library to control `when and how` data is fetched, 
// rather than `executing it immediately on every render`

// Deferred Execution: 
// React Query decides when to call your function—for example, 
// only when the queryKey changes, when the window is refocused, or after a specific staleTime has passed.

// Preventing Constant Re-fetching: 
// If you called `getWorkspaceByIdApi(workspaceId)` directly instead of passing it as `() => getWorkspaceByIdApi(workspaceId)`, 
// the API call would trigger immediately every time your component renders, leading to `infinite loops` and `wasted network requests`.

// Automatic Retries: 
// If the fetch fails, React Query can use the callback to automatically retry the request.

// Requirement: The `queryFn` must `return` a `Promise` that either `resolves` with the data or `throws an error`.



// enabled: Boolean(workspaceId):
// This is a safety guard. 
// It tells the query: 
// "Don't try to fetch anything if we don't have an ID yet!" (Prevents 400 errors on page load).

