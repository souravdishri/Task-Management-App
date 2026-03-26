import { useParams, useNavigate, Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { useWorkspaceDetailQuery } from "../hooks/useWorkspaceDetailQuery.js";
import { LabelManager } from "../../labels/components/LabelManager.jsx";
import {
  useUpdateWorkspaceMutation,
  useArchiveWorkspaceMutation,
  useInviteMemberMutation,
  useRemoveMemberMutation,
  useChangeMemberRoleMutation,
  useLeaveWorkspaceMutation,
  useTransferOwnershipMutation,
} from "../hooks/useWorkspaceMutations.js";

export function WorkspaceSettingsPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const detailQuery = useWorkspaceDetailQuery(workspaceId);

  const ws = detailQuery.data?.workspace;

  const updateMutation = useUpdateWorkspaceMutation(workspaceId);
  const archiveMutation = useArchiveWorkspaceMutation();
  const inviteMutation = useInviteMemberMutation(workspaceId);
  const removeMutation = useRemoveMemberMutation(workspaceId);
  const roleMutation = useChangeMemberRoleMutation(workspaceId);
  const leaveMutation = useLeaveWorkspaceMutation();
  const transferMutation = useTransferOwnershipMutation(workspaceId);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("workspace");

  const [inviteUserId, setInviteUserId] = useState("");
  const [inviteRole, setInviteRole] = useState("MEMBER");
  const [newOwnerId, setNewOwnerId] = useState("");

  // Sync local form with fetched workspace
  useMemo(() => {
    if (ws) {
      setName(ws.name ?? "");
      setDescription(ws.description ?? "");
      setVisibility(ws.visibility ?? "workspace");
    }
  }, [ws]);

  if (detailQuery.isLoading) return <p className="text-sm text-gray-600">Loading workspace…</p>;
  if (detailQuery.isError)
    return (
      <div className="space-y-2">
        <p className="text-sm text-red-600">{detailQuery.error?.message || "Failed to load"}</p>
        <Link className="text-sm text-blue-600 hover:underline" to="/app/tasks">
          Back to tasks
        </Link>
      </div>
    );

  if (!ws) return <p className="text-sm text-gray-600">Workspace not found.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Workspace settings</h2>
          <p className="text-sm text-gray-600">{ws.name}</p>
        </div>
        <Link className="text-sm text-blue-600 hover:underline" to="/app/tasks">
          Back
        </Link>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">General</h3>
        <div className="mt-3 grid gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Visibility</label>
            <select
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
            >
              <option value="private">Private</option>
              <option value="shared">Shared</option>
              <option value="workspace">Workspace</option>
            </select>
          </div>

          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({ workspaceId, patch: { name, description, visibility } })
            }
            className="w-fit rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {updateMutation.isPending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Members</h3>

        <div className="mt-3 space-y-3">
          {ws.members?.map((m) => (
            <div key={m._id ?? m.user?._id} className="flex items-center justify-between gap-3">
              <div className="text-sm">
                <p className="font-medium text-gray-800">{m.user?.fullName || "Unknown"}</p>
                <p className="text-xs text-gray-500">{m.user?.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="rounded-md border border-gray-300 px-2 py-1 text-sm"
                  value={m.role}
                  onChange={(e) =>
                    roleMutation.mutate({ workspaceId, userId: m.user?._id, role: e.target.value })
                  }
                >
                  <option value="OWNER">OWNER</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="MEMBER">MEMBER</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeMutation.mutate({ workspaceId, userId: m.user?._id })}
                  className="rounded-md border border-red-200 px-2 py-1 text-sm text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 border-t pt-4">
          <h4 className="text-sm font-medium text-gray-800">Invite member</h4>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <input
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder="User ID"
              value={inviteUserId}
              onChange={(e) => setInviteUserId(e.target.value)}
            />
            <select
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              <option value="MEMBER">MEMBER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <button
              type="button"
              disabled={inviteMutation.isPending}
              onClick={() =>
                inviteMutation.mutate({ workspaceId, userId: inviteUserId, role: inviteRole })
              }
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              Invite
            </button>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            This backend invite expects a <span className="font-mono">userId</span>.
          </p>
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <LabelManager workspaceId={workspaceId} />
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Ownership</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <input
            className="rounded-md border border-gray-300 px-3 py-2 text-sm sm:col-span-2"
            placeholder="New owner userId"
            value={newOwnerId}
            onChange={(e) => setNewOwnerId(e.target.value)}
          />
          <button
            type="button"
            disabled={transferMutation.isPending}
            onClick={() => transferMutation.mutate({ workspaceId, newOwnerId })}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Transfer
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={leaveMutation.isPending}
          onClick={() =>
            leaveMutation.mutate(workspaceId, {
              onSuccess: () => navigate("/app/tasks", { replace: true }),
            })
          }
          className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Leave workspace
        </button>
        <button
          type="button"
          disabled={archiveMutation.isPending}
          onClick={() =>
            archiveMutation.mutate(workspaceId, {
              onSuccess: () => navigate("/app/tasks", { replace: true }),
            })
          }
          className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Archive workspace
        </button>
      </div>
    </div>
  );
}

