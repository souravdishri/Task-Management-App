import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  uploadAttachmentApi,
  deleteAttachmentApi,
  replaceAttachmentApi,
} from "../api/attachmentsApi.js";
import { attachmentKeys } from "./attachmentKeys.js";

export function useUploadAttachmentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file) => uploadAttachmentApi({ taskId, file }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: attachmentKeys.taskAttachments(taskId) });
    },
  });
}

export function useDeleteAttachmentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteAttachmentApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: attachmentKeys.taskAttachments(taskId) });
    },
  });
}

export function useReplaceAttachmentMutation(taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: replaceAttachmentApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: attachmentKeys.taskAttachments(taskId) });
    },
  });
}

