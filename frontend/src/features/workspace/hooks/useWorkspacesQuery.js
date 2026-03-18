import { useQuery } from "@tanstack/react-query";
import { getMyWorkspacesApi } from "../api/workspacesApi.js";
import { workspaceKeys } from "./workspaceKeys.js";

export function useWorkspacesQuery() {
  return useQuery({
    queryKey: workspaceKeys.all,
    queryFn: getMyWorkspacesApi,
  });
}

