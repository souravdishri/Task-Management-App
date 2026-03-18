import { axiosClient } from "../../../shared/lib/axiosClient.js";

export async function addCommentApi({ taskId, content }) {
  const res = await axiosClient.post(`/api/v1/comments/tasks/${taskId}/comments`, { content });
  return { comment: res.data.data.comment ?? res.data.data, raw: res.data.data };
}

export async function getTaskCommentsApi(taskId) {
  const res = await axiosClient.get(`/api/v1/comments/tasks/${taskId}/comments`);
  return { comments: res.data.data.comments ?? res.data.data, raw: res.data.data };
}

export async function updateCommentApi({ commentId, patch }) {
  const res = await axiosClient.patch(`/api/v1/comments/${commentId}`, patch);
  return { comment: res.data.data.comment ?? res.data.data, raw: res.data.data };
}

export async function deleteCommentApi(commentId) {
  const res = await axiosClient.delete(`/api/v1/comments/${commentId}`);
  return { ok: true, raw: res.data.data };
}

export async function pinCommentApi(commentId) {
  const res = await axiosClient.patch(`/api/v1/comments/${commentId}/pin`);
  return { comment: res.data.data.comment ?? res.data.data, raw: res.data.data };
}

export async function unpinCommentApi(commentId) {
  const res = await axiosClient.patch(`/api/v1/comments/${commentId}/unpin`);
  return { comment: res.data.data.comment ?? res.data.data, raw: res.data.data };
}

export async function toggleReactionApi({ commentId, type }) {
  const res = await axiosClient.post(`/api/v1/comments/${commentId}/toggle-reaction`, { type });
  return { comment: res.data.data.comment ?? res.data.data, raw: res.data.data };
}

