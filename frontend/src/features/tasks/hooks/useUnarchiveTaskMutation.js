import { useMutation, useQueryClient } from "@tanstack/react-query";
import { unarchiveTaskApi } from "../api/tasksApi.js";
import { taskKeys } from "./useTasksQuery.js";

export function useUnarchiveTaskMutation(paramsForArchivedList, paramsForActiveList) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (taskId) => unarchiveTaskApi(taskId),
    onMutate: async (taskId) => {
      // Optimistically remove from archived list
      if (paramsForArchivedList) {
        await qc.cancelQueries({ queryKey: taskKeys.list(paramsForArchivedList) });
      }
      const prevArchived = paramsForArchivedList
        ? qc.getQueryData(taskKeys.list(paramsForArchivedList))
        : null;

      if (paramsForArchivedList) {
        qc.setQueryData(taskKeys.list(paramsForArchivedList), (old) => {
          const tasks = old?.tasks ?? [];
          return { tasks: tasks.filter((t) => String(t._id) !== String(taskId)) };
        });
      }

      return { prevArchived };
    },
    onError: (_err, _vars, ctx) => {
      if (paramsForArchivedList && ctx?.prevArchived) {
        qc.setQueryData(taskKeys.list(paramsForArchivedList), ctx.prevArchived);
      }
    },
    onSuccess: () => {
      if (paramsForActiveList) {
        qc.invalidateQueries({ queryKey: taskKeys.list(paramsForActiveList), exact: false });
      }
    },
    onSettled: () => {
      if (paramsForArchivedList) {
        qc.invalidateQueries({ queryKey: taskKeys.list(paramsForArchivedList), exact: false });
      }
    },
  });
}

