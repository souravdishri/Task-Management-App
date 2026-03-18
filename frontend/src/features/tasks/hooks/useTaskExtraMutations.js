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
    mutationFn: (items) => reorderTasksApi({ workspaceId, items }),
  });
}

export function useBulkUpdateTasksMutation(workspaceId) {
  return useMutation({
    mutationFn: (updates) => bulkUpdateTasksApi({ workspaceId, updates }),
  });
}

