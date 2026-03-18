import { useQuery } from "@tanstack/react-query";
import { getTaskCommentsApi } from "../api/commentsApi.js";
import { commentKeys } from "./commentKeys.js";

export function useTaskCommentsQuery(taskId) {
  return useQuery({
    queryKey: commentKeys.taskComments(taskId),
    queryFn: () => getTaskCommentsApi(taskId),
    enabled: Boolean(taskId),
  });
}

