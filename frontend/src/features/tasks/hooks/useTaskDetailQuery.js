import { useQuery } from "@tanstack/react-query";
import { getTaskByIdApi } from "../api/tasksApi.js";
import { taskDetailKeys } from "./taskDetailKeys.js";

export function useTaskDetailQuery(taskId) {
  return useQuery({
    queryKey: taskDetailKeys.detail(taskId),
    queryFn: () => getTaskByIdApi(taskId),
    enabled: Boolean(taskId),
  });
}

