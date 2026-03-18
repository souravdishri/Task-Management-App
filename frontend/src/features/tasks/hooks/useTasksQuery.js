import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getTasksApi } from "../api/tasksApi.js";

export const taskKeys = {
  list: (params) => ["tasks", params],
};

export function useTasksQuery(params) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => getTasksApi(params),
    enabled: Boolean(params?.workspaceId),
    placeholderData: keepPreviousData,
  });
}

