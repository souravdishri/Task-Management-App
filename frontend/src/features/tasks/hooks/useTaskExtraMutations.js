import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  deleteTaskPermanentlyApi,
  updateTaskStatusApi,
  assignUsersToTaskApi,
  unassignUserFromTaskApi,
  assignTaskToSelfApi,
  reorderTasksApi,
  bulkUpdateTasksApi,
  addLabelsToTaskApi,
  removeLabelFromTaskApi,
} from "../api/tasksApi.js";
import { taskDetailKeys } from "./taskDetailKeys.js";
import { taskKeys } from "./useTasksQuery.js";

export function useUpdateTaskStatusMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateTaskStatusApi,
    onSuccess: (data) => {
      qc.setQueryData(taskDetailKeys.detail(data.task._id), data);
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useAssignUsersToTaskMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assignUsersToTaskApi,
    onSuccess: (data) => {
      qc.setQueryData(taskDetailKeys.detail(data.task._id), data);
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useUnassignUserFromTaskMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: unassignUserFromTaskApi,
    onSuccess: (data) => {
      qc.setQueryData(taskDetailKeys.detail(data.task._id), data);
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useAssignTaskToSelfMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assignTaskToSelfApi,
    onSuccess: (data) => {
      qc.setQueryData(taskDetailKeys.detail(data.task._id), data);
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useDeleteTaskPermanentlyMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTaskPermanentlyApi,
    onSuccess: (data) => {
      qc.removeQueries({ queryKey: taskDetailKeys.detail(data.task._id) });
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useAddLabelsToTaskMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addLabelsToTaskApi,
    onSuccess: (data) => {
      qc.setQueryData(taskDetailKeys.detail(data.task._id), data);
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useRemoveLabelFromTaskMutation(listParams) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: removeLabelFromTaskApi,
    onSuccess: (data) => {
      qc.setQueryData(taskDetailKeys.detail(data.task._id), data);
      qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    },
  });
}

export function useReorderTasksMutation(workspaceId) {
  return useMutation({
    // we use the "Callback" Way (When you need to "inject" extra data)
    mutationFn: (items) => reorderTasksApi({ workspaceId, items }),
  });
}

export function useBulkUpdateTasksMutation(workspaceId) {
  return useMutation({
    mutationFn: (updates) => bulkUpdateTasksApi({ workspaceId, updates }),
  });
}



// Notes:
// The reason you use a callback function (the arrow function (items) => ...) instead of passing the API function directly is because of `parameter mismatch`.

// The difference comes down to who provides the data and how many arguments the API function expects.

// 1. The "Normal" Way (Direct Reference)
// mutationFn: addLabelsToTaskApi

// When to use it: 
// Use this when your API function (`addLabelsToTaskApi`) is designed to take `exactly one argument`, 
// and that argument contains `everything` needed for the request.
// How it works: 
// When you call .mutate({ taskId, labels }) in your component, React Query takes that object and hands it directly to the API function.
// Arguments: 
// Takes exactly `one` argument from `.mutate()`.


// 2. The "Callback" Way (Arrow Function)
// mutationFn: (items) => reorderTasksApi({ workspaceId, items })

// When to use it: 
// Use this when your API function needs `extra data` that the component calling it doesn't have (or shouldn't have to worry about).
// How it works: 
// In this case, `workspaceId` is already known by the hook (from `workspaceId` or a variable), 
// but `items` only exists when the user actually performs the action. 
// The callback "glues" them together.
// Arguments:
// Merges data from `.mutate()` and `variables` in the hook.

// Rule of Thumb:
// - If your API function signature is `apiFunc(data)`, go Normal.
// - If your API function signature is `apiFunc(id, data)` or requires `variables` from outside the `mutate` call, go Callback.



