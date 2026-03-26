/**
 * Tasks API (feature module)
 *
 * Backend:
 * - GET    /api/v1/tasks?workspaceId=... -> { data: { tasks } }
 * - POST   /api/v1/tasks                -> { data: { task } }
 * - PATCH  /api/v1/tasks/:taskId        -> { data: { task } }
 * - DELETE /api/v1/tasks/:taskId        -> { data: { task } } (archives)
 */

import { axiosClient } from "../../../shared/lib/axiosClient.js";

export async function getTasksApi(params) {
  const res = await axiosClient.get("/api/v1/tasks", { params });
  return { tasks: res.data.data.tasks };
}

export async function createTaskApi(payload) {
  const res = await axiosClient.post("/api/v1/tasks", payload);
  return { task: res.data.data.task };
}

export async function updateTaskApi({ taskId, patch }) {
  const res = await axiosClient.patch(`/api/v1/tasks/${taskId}`, patch);
  return { task: res.data.data.task };
}

export async function archiveTaskApi(taskId) {
  const res = await axiosClient.delete(`/api/v1/tasks/${taskId}`);
  return { task: res.data.data.task };
}

export async function unarchiveTaskApi(taskId) {
  const res = await axiosClient.patch(`/api/v1/tasks/${taskId}/unarchive`, {});
  return { task: res.data.data.task };
}

export async function getTaskByIdApi(taskId) {
  const res = await axiosClient.get(`/api/v1/tasks/${taskId}`);
  return { task: res.data.data.task };
}

export async function deleteTaskPermanentlyApi(taskId) {
  const res = await axiosClient.delete(`/api/v1/tasks/${taskId}/permanent`);
  return { task: res.data.data.task };
}

export async function updateTaskStatusApi({ taskId, status }) {
  const res = await axiosClient.patch(`/api/v1/tasks/${taskId}/status`, { status });
  return { task: res.data.data.task };
}

export async function assignUsersToTaskApi({ taskId, userIds }) {
  const res = await axiosClient.post(`/api/v1/tasks/${taskId}/assignees`, { userIds });
  return { task: res.data.data.task };
}

export async function unassignUserFromTaskApi({ taskId, userId }) {
  const res = await axiosClient.delete(`/api/v1/tasks/${taskId}/assignees/${userId}`);
  return { task: res.data.data.task };
}

export async function assignTaskToSelfApi(taskId) {
  const res = await axiosClient.post(`/api/v1/tasks/${taskId}/assign-self`, {});
  return { task: res.data.data.task };
}

export async function reorderTasksApi({ workspaceId, items }) {
  // Backend expects body: { orders: [{ taskId, order }] }
  const orders = Array.isArray(items) ? items : [];
  const res = await axiosClient.patch(`/api/v1/tasks/reorder/${workspaceId}`, { orders });
  return res.data.data;
}

export async function bulkUpdateTasksApi({ workspaceId, updates }) {
  // Backend expects body: { items: [{ taskId, updates: {...} }] }
  const items = Array.isArray(updates) ? updates : [];
  const res = await axiosClient.patch(`/api/v1/tasks/bulk-update/${workspaceId}`, { items });
  return res.data.data;
}

export async function addLabelsToTaskApi({ taskId, labelIds }) {
  // Backend expects body: { labels: [...] }
  const res = await axiosClient.post(`/api/v1/tasks/${taskId}/labels`, { labels: labelIds });
  return { task: res.data.data.task };
}

export async function removeLabelFromTaskApi({ taskId, labelId }) {
  const res = await axiosClient.delete(`/api/v1/tasks/${taskId}/labels/${labelId}`);
  return { task: res.data.data.task };
}

