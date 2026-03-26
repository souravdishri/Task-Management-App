import { useQuery } from "@tanstack/react-query";
import { getLabelsApi } from "../api/labelsApi.js";
import { labelKeys } from "./labelKeys.js";

export function useLabelsQuery({ workspaceId, search }) {
  return useQuery({
    queryKey: labelKeys.list(workspaceId, search),
    queryFn: () => getLabelsApi({ workspaceId, search }),
    enabled: Boolean(workspaceId),
    staleTime: 5 * 60 * 1000,
  });
}

