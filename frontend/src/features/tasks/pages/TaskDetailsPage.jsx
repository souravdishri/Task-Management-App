import { Link, useParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { useTaskDetailQuery } from "../hooks/useTaskDetailQuery.js";
import { useUpdateTaskMutation } from "../hooks/useUpdateTaskMutation.js";
import { useArchiveTaskMutation } from "../hooks/useArchiveTaskMutation.js";
import {
  useUpdateTaskStatusMutation,
  useAssignUsersToTaskMutation,
  useUnassignUserFromTaskMutation,
  useAssignTaskToSelfMutation,
  useDeleteTaskPermanentlyMutation,
} from "../hooks/useTaskExtraMutations.js";
import { TaskForm } from "../components/TaskForm.jsx";
import { CommentsPanel } from "../../comments/components/CommentsPanel.jsx";
import { AttachmentsPanel } from "../../attachments/components/AttachmentsPanel.jsx";
import { useLabelsQuery } from "../../labels/hooks/useLabelsQuery.js";
import { LabelBadge } from "../../labels/components/LabelBadge.jsx";

export function TaskDetailsPage() {
  const { taskId } = useParams();
  const detailQuery = useTaskDetailQuery(taskId);
  const task = detailQuery.data?.task;

  const labelsQuery = useLabelsQuery({ workspaceId: task?.workspace, search: "" });
  const labels = labelsQuery.data?.labels ?? [];
  const labelsById = useMemo(() => {
    const map = {};
    for (const l of labels) map[String(l._id ?? l.id)] = l;
    return map;
  }, [labels]);

  // We reuse listParams just to invalidate list caches; workspaceId can come from task once loaded.
  const listParams = useMemo(
    () => ({ workspaceId: task?.workspace, isArchived: "false", page: 1, limit: 50 }),
    [task?.workspace],
  );

  const updateMutation = useUpdateTaskMutation(listParams);
  const archiveMutation = useArchiveTaskMutation(listParams);
  const statusMutation = useUpdateTaskStatusMutation(listParams);
  const assignMutation = useAssignUsersToTaskMutation(listParams);
  const unassignMutation = useUnassignUserFromTaskMutation(listParams);
  const assignSelfMutation = useAssignTaskToSelfMutation(listParams);
  const permanentDeleteMutation = useDeleteTaskPermanentlyMutation(listParams);

  const [assignUserId, setAssignUserId] = useState("");

  if (detailQuery.isLoading) return <p className="text-sm text-gray-600">Loading task…</p>;
  if (detailQuery.isError)
    return (
      <div className="space-y-2">
        <p className="text-sm text-red-600">{detailQuery.error?.message || "Failed to load task"}</p>
        <Link className="text-sm text-blue-600 hover:underline" to="/app/tasks">
          Back
        </Link>
      </div>
    );

  if (!task) return <p className="text-sm text-gray-600">Task not found.</p>;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Task details</h2>
          <p className="text-sm text-gray-600">{task.title}</p>
          {task.labels?.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {task.labels.map((labelId) => {
                const id = String(labelId);
                const label = labelsById[id];
                if (!label) return <LabelBadge key={id} label={{ id, name: "Unknown", color: "#6b7280" }} />;
                return <LabelBadge key={id} label={label} />;
              })}
            </div>
          ) : null}
        </div>
        <Link className="text-sm text-blue-600 hover:underline" to="/app/tasks">
          Back
        </Link>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Edit</h3>
        <div className="mt-3">
          <TaskForm
            mode="edit"
            initialTask={task}
            isSubmitting={updateMutation.isPending}
            onSubmit={(payload) => updateMutation.mutate(payload)}
            serverError={updateMutation.error?.message || ""}
          />
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Status</h3>
        <div className="mt-3 flex items-center gap-2">
          <select
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={task.status}
            onChange={(e) => statusMutation.mutate({ taskId: task._id, status: e.target.value })}
          >
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="blocked">Blocked</option>
            <option value="done">Done</option>
          </select>
          {statusMutation.isPending ? <span className="text-xs text-gray-500">Saving…</span> : null}
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800">Assignees</h3>
        <div className="mt-3 space-y-2">
          <button
            type="button"
            className="rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
            disabled={assignSelfMutation.isPending}
            onClick={() => assignSelfMutation.mutate(task._id)}
          >
            Assign to self
          </button>

          <div className="flex gap-2">
            <input
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder="User ID to assign"
              value={assignUserId}
              onChange={(e) => setAssignUserId(e.target.value)}
            />
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
              disabled={!assignUserId || assignMutation.isPending}
              onClick={() => assignMutation.mutate({ taskId: task._id, userIds: [assignUserId] })}
            >
              Assign
            </button>
          </div>

          <div className="pt-2">
            {task.assignees?.length ? (
              <ul className="space-y-1 text-sm text-gray-700">
                {task.assignees.map((u) => (
                  <li key={u} className="flex items-center justify-between">
                    <span className="font-mono text-xs">{u}</span>
                    <button
                      type="button"
                      className="text-xs text-red-600 hover:underline"
                      onClick={() => unassignMutation.mutate({ taskId: task._id, userId: u })}
                    >
                      unassign
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-600">No assignees.</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          disabled={archiveMutation.isPending}
          onClick={() => archiveMutation.mutate(task._id)}
        >
          Archive task
        </button>
        <button
          type="button"
          className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          disabled={permanentDeleteMutation.isPending}
          onClick={() => permanentDeleteMutation.mutate(task._id)}
        >
          Delete permanently
        </button>
      </div>

      <CommentsPanel taskId={task._id} />

      <AttachmentsPanel taskId={task._id} />
    </div>
  );
}

