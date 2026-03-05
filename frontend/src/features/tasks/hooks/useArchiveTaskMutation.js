import { useMutation, useQueryClient } from "@tanstack/react-query";
import { archiveTaskApi } from "../api/tasksApi.js";
import { taskKeys } from "./useTasksQuery.js";

export function useArchiveTaskMutation(paramsForList) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: archiveTaskApi,
    onMutate: async (taskId) => {
      await qc.cancelQueries({ queryKey: taskKeys.list(paramsForList) });
      const prev = qc.getQueryData(taskKeys.list(paramsForList));

      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const tasks = old?.tasks ?? [];
        return { tasks: tasks.filter((t) => t._id !== taskId) };
      });

      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(taskKeys.list(paramsForList), ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: taskKeys.list(paramsForList) });
    },
  });
}

