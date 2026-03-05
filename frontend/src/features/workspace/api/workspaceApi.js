/**
 * Workspace API (feature module)
 *
 * Backend:
 * - GET    /api/v1/workspaces            -> { data: { workspaces } }
 * - POST   /api/v1/workspaces            -> { data: { workspace } }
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

