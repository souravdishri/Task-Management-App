import { useQuery } from "@tanstack/react-query";
import { getTaskAttachmentsApi } from "../api/attachmentsApi.js";
import { attachmentKeys } from "./attachmentKeys.js";

export function useTaskAttachmentsQuery(taskId) {
  return useQuery({
    queryKey: attachmentKeys.taskAttachments(taskId),
    queryFn: () => getTaskAttachmentsApi(taskId),
    enabled: Boolean(taskId),
  });
}

