import { useQuery } from "@tanstack/react-query";
import { getMyWorkspacesApi } from "../api/workspaceApi.js";

export const workspaceKeys = {
  all: ["workspaces"],
};

export function useWorkspacesQuery() {
  return useQuery({
    queryKey: workspaceKeys.all,
    queryFn: getMyWorkspacesApi,
  });
}

