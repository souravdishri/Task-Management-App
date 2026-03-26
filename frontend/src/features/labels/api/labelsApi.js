import { axiosClient } from "../../../shared/lib/axiosClient.js";

/**
 * Label API (backend mounted at /api/v1/labels)
 *
 * Backend notes:
 * - GET /api/v1/labels requires `workspaceId` query param (validated in controller)
 * - Create/update/delete are workspace-scoped via route params + label owner checks
 */

export async function getLabelsApi({ workspaceId, search }) {
  const params = { workspaceId };
  if (search) params.search = search;

  const res = await axiosClient.get("/api/v1/labels", { params });
  return { labels: res.data.data.labels ?? res.data.data };
}

export async function createLabelApi({ workspaceId, payload }) {
  const res = await axiosClient.post(`/api/v1/labels/${workspaceId}`, payload);
  return { label: res.data.data.label ?? res.data.data };
}

export async function updateLabelApi({ labelId, patch }) {
  const res = await axiosClient.patch(`/api/v1/labels/${labelId}`, patch);
  return { label: res.data.data.label ?? res.data.data };
}

export async function deleteLabelApi(labelId) {
  const res = await axiosClient.delete(`/api/v1/labels/${labelId}`);
  return { ok: true, raw: res.data.data };
}

