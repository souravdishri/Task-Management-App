import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  updateWorkspaceApi,
  archiveWorkspaceApi,
  inviteMemberApi,
  removeMemberApi,
  changeMemberRoleApi,
  leaveWorkspaceApi,
  transferOwnershipApi,
} from "../api/workspacesApi.js";
import { workspaceKeys } from "./workspaceKeys.js";

export function useUpdateWorkspaceMutation(workspaceId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateWorkspaceApi,
    onSuccess: (data) => {
      console.log("updateWorkspaceMutation onSuccess", data);

      qc.setQueryData(workspaceKeys.detail(workspaceId), data); // update the workspace in the cache
      qc.invalidateQueries({ queryKey: workspaceKeys.all });  // invalidate the all workspaces query to get the latest data
    },
  });
}

export function useArchiveWorkspaceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: archiveWorkspaceApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
}

export function useInviteMemberMutation(workspaceId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: inviteMemberApi,
    onSuccess: (data) => {
      qc.setQueryData(workspaceKeys.detail(workspaceId), data);
    },
  });
}

export function useRemoveMemberMutation(workspaceId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: removeMemberApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: workspaceKeys.detail(workspaceId) });
    },
  });
}

export function useChangeMemberRoleMutation(workspaceId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: changeMemberRoleApi,
    onSuccess: (data) => {
      qc.setQueryData(workspaceKeys.detail(workspaceId), data);
    },
  });
}

export function useLeaveWorkspaceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: leaveWorkspaceApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
}

export function useTransferOwnershipMutation(workspaceId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: transferOwnershipApi,
    onSuccess: (data) => {
      qc.setQueryData(workspaceKeys.detail(workspaceId), data);
      qc.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
}

