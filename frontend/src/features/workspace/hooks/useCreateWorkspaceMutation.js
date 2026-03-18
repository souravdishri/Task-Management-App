import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkspaceApi } from "../api/workspacesApi.js";
import { workspaceKeys } from "./workspaceKeys.js";

export function useCreateWorkspaceMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: createWorkspaceApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
}

