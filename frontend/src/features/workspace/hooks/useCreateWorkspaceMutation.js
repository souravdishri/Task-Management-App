import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkspaceApi } from "../api/workspaceApi.js";
import { workspaceKeys } from "./useWorkspacesQuery.js";

export function useCreateWorkspaceMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: createWorkspaceApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
}

