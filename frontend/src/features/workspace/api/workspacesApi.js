/**
 * Workspaces API (single module)
 *
 * Backend routes:
 * - POST   /api/v1/workspaces
 * - GET    /api/v1/workspaces
 * - GET    /api/v1/workspaces/:workspaceId
 * - PATCH  /api/v1/workspaces/:workspaceId
 * - DELETE /api/v1/workspaces/:workspaceId
 *
 * Member routes:
 * - POST   /api/v1/workspaces/:workspaceId/invite
 * - DELETE /api/v1/workspaces/:workspaceId/members/:userId
 * - PATCH  /api/v1/workspaces/:workspaceId/members/:userId
 * - POST   /api/v1/workspaces/:workspaceId/leave
 * - PATCH  /api/v1/workspaces/:workspaceId/transfer-ownership
 */

import { axiosClient } from "../../../shared/lib/axiosClient.js";

export async function getMyWorkspacesApi() {
  const res = await axiosClient.get("/api/v1/workspaces");
  return { workspaces: res.data.data.workspaces };
}

export async function createWorkspaceApi(payload) {
  const res = await axiosClient.post("/api/v1/workspaces", payload);
  return { workspace: res.data.data.workspace };
}

export async function getWorkspaceByIdApi(workspaceId) {
  const res = await axiosClient.get(`/api/v1/workspaces/${workspaceId}`);
  return { workspace: res.data.data.workspace };
}

export async function updateWorkspaceApi({ workspaceId, patch }) {
  const res = await axiosClient.patch(`/api/v1/workspaces/${workspaceId}`, patch);
  return { workspace: res.data.data.workspace };
}

export async function archiveWorkspaceApi(workspaceId) {
  const res = await axiosClient.delete(`/api/v1/workspaces/${workspaceId}`);
  return { workspace: res.data.data.workspace ?? null };
}

export async function inviteMemberApi({ workspaceId, userId, role }) {
  const res = await axiosClient.post(`/api/v1/workspaces/${workspaceId}/invite`, { userId, role });
  return { workspace: res.data.data.workspace };
}

export async function removeMemberApi({ workspaceId, userId }) {
  const res = await axiosClient.delete(`/api/v1/workspaces/${workspaceId}/members/${userId}`);
  return { workspace: res.data.data.workspace ?? null };
}

export async function changeMemberRoleApi({ workspaceId, userId, role }) {
  const res = await axiosClient.patch(`/api/v1/workspaces/${workspaceId}/members/${userId}`, {
    role,
  });
  return { workspace: res.data.data.workspace };
}

export async function leaveWorkspaceApi(workspaceId) {
  const res = await axiosClient.post(`/api/v1/workspaces/${workspaceId}/leave`, {});
  return { ok: true, data: res.data.data };
}

export async function transferOwnershipApi({ workspaceId, newOwnerId }) {
  const res = await axiosClient.patch(`/api/v1/workspaces/${workspaceId}/transfer-ownership`, {
    newOwnerId,
  });
  return { workspace: res.data.data.workspace };
}

