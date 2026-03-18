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

