import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  addCommentApi,
  updateCommentApi,
  deleteCommentApi,
  pinCommentApi,
  unpinCommentApi,
  toggleReactionApi,
} from "../api/commentsApi.js";
import { commentKeys } from "./commentKeys.js";

export function useAddCommentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (content) => addCommentApi({ taskId, content }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commentKeys.taskComments(taskId) });
    },
  });
}

export function useUpdateCommentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateCommentApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commentKeys.taskComments(taskId) });
    },
  });
}

export function useDeleteCommentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCommentApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commentKeys.taskComments(taskId) });
    },
  });
}

export function usePinCommentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: pinCommentApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commentKeys.taskComments(taskId) });
    },
  });
}

export function useUnpinCommentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: unpinCommentApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commentKeys.taskComments(taskId) });
    },
  });
}

export function useToggleReactionMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: toggleReactionApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: commentKeys.taskComments(taskId) });
    },
  });
}

