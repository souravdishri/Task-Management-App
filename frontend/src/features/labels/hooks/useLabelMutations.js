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



// Notes:

// What does `exact: false` do? (The "Fuzzy" Match)
// This is a powerful feature of React Query.
// When you call `invalidateQueries`, React Query looks for matching keys in its cache to refresh them.

// If `exact: true`: 
// It only refreshes the query that matches the array `perfectly`.
// Example: 
// If your key is `["labels", "workspace123"]`, it won't refresh `["labels", "workspace123", "search-term"]`.

// If `exact: false` (Default): 
// it refreshes any query key that `starts with` that array.
// Example: 
// Using `queryKey: ["labels"]` with `exact: false` will refresh:
// ["labels"]
// ["labels", "workspace123"]
// ["labels", "workspace456", "active"]

