import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTaskApi } from "../api/tasksApi.js";
import { taskKeys } from "./useTasksQuery.js";

export function useCreateTaskMutation(paramsForList) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: createTaskApi,
    onMutate: async (newTask) => {
      await qc.cancelQueries({ queryKey: taskKeys.list(paramsForList) });

      const prev = qc.getQueryData(taskKeys.list(paramsForList));

      // Optimistic: add temp task at top
      const tempTask = {
        _id: `temp-${Date.now()}`,
        title: newTask.title,
        description: newTask.description ?? "",
        status: newTask.status ?? "todo",
        priority: newTask.priority ?? "medium",
        workspace: newTask.workspace,
        createdAt: new Date().toISOString(),
        optimistic: true,
      };

      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const oldTasks = old?.tasks ?? [];
        return { tasks: [tempTask, ...oldTasks] };
      });

      return { prev, tempId: tempTask._id };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(taskKeys.list(paramsForList), ctx.prev);
    },
    onSuccess: (data, _vars, ctx) => {
      // Replace temp with real task
      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const oldTasks = old?.tasks ?? [];
        const replaced = oldTasks.map((t) => (t._id === ctx?.tempId ? data.task : t));
        return { tasks: replaced };
      });
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: taskKeys.list(paramsForList) });
    },
  });
}

