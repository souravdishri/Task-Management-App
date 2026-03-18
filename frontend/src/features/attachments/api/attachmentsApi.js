import { axiosClient } from "../../../shared/lib/axiosClient.js";

// Note: upload/replace use multipart/form-data (FormData)

export async function uploadAttachmentApi({ taskId, file }) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await axiosClient.post(`/api/v1/attachments/task/${taskId}`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return { attachment: res.data.data.attachment ?? res.data.data, raw: res.data.data };
}

export async function getTaskAttachmentsApi(taskId) {
  const res = await axiosClient.get(`/api/v1/attachments/task/${taskId}`);
  return { attachments: res.data.data.attachments ?? res.data.data, raw: res.data.data };
}

export async function getAttachmentByIdApi(attachmentId) {
  const res = await axiosClient.get(`/api/v1/attachments/info/${attachmentId}`);
  return { attachment: res.data.data.attachment ?? res.data.data, raw: res.data.data };
}

export async function deleteAttachmentApi(attachmentId) {
  const res = await axiosClient.delete(`/api/v1/attachments/info/${attachmentId}`);
  return { ok: true, raw: res.data.data };
}

export async function replaceAttachmentApi({ attachmentId, file }) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await axiosClient.patch(`/api/v1/attachments/info/${attachmentId}/replace`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return { attachment: res.data.data.attachment ?? res.data.data, raw: res.data.data };
}

export async function bulkDeleteAttachmentsApi({ taskId }) {
  // Backend expects attachmentIds in body (optional). If omitted, backend may delete all or error.
  const res = await axiosClient.delete(`/api/v1/attachments/task/${taskId}/bulk-delete`, {
    data: { attachmentIds: [] },
  });
  return { ok: true, raw: res.data.data };
}

