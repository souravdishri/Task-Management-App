import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateTaskApi } from "../api/tasksApi.js";
import { taskKeys } from "./useTasksQuery.js";

export function useUpdateTaskMutation(paramsForList) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: updateTaskApi,
    onMutate: async ({ taskId, patch }) => {
      await qc.cancelQueries({ queryKey: taskKeys.list(paramsForList) });
      const prev = qc.getQueryData(taskKeys.list(paramsForList));

      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const tasks = old?.tasks ?? [];
        return {
          tasks: tasks.map((t) => (t._id === taskId ? { ...t, ...patch, optimistic: true } : t)),
        };
      });

      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(taskKeys.list(paramsForList), ctx.prev);
    },
    onSuccess: (data) => {
      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const tasks = old?.tasks ?? [];
        return { tasks: tasks.map((t) => (t._id === data.task._id ? data.task : t)) };
      });
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: taskKeys.list(paramsForList) });
    },
  });
}

