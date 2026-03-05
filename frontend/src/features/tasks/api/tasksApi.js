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

