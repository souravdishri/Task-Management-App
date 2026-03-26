import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createLabelApi, updateLabelApi, deleteLabelApi } from "../api/labelsApi.js";
import { labelKeys } from "./labelKeys.js";

export function useCreateLabelMutation(workspaceId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => createLabelApi({ workspaceId, payload }),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: labelKeys.list(workspaceId, ""),
        exact: false,
      }),
  });
}

export function useUpdateLabelMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ labelId, patch }) => updateLabelApi({ labelId, patch }),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["labels"],
        exact: false,
      }),
  });
}

export function useDeleteLabelMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (labelId) => deleteLabelApi(labelId),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["labels"],
        exact: false,
      }),
  });
}

