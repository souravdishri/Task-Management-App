import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspacesQuery } from "../../workspace/hooks/useWorkspacesQuery.js";
import { CreateWorkspaceForm } from "../../workspace/components/CreateWorkspaceForm.jsx";
import { useTasksQuery } from "../hooks/useTasksQuery.js";
import { useCreateTaskMutation } from "../hooks/useCreateTaskMutation.js";
import { useUpdateTaskMutation } from "../hooks/useUpdateTaskMutation.js";
import { useArchiveTaskMutation } from "../hooks/useArchiveTaskMutation.js";
import { TaskForm } from "../components/TaskForm.jsx";
import { TaskList } from "../components/TaskList.jsx";

// here we are getting the workspace id from the local storage
function getStoredWorkspaceId() {
  try {
    return localStorage.getItem("tma.workspaceId") || "";
  } catch {
    return "";
  }
}

// here we are setting the workspace id to the local storage
function setStoredWorkspaceId(id) {
  try {
    localStorage.setItem("tma.workspaceId", id);
  } catch {
    // ignore
  }
}

// here we are getting the workspace id from the local storage and setting the workspace id to the local storage
export function TasksPage() {
  const [workspaceId, setWorkspaceId] = useState(getStoredWorkspaceId());
  // here we are using the `editingTask` state to store the task id when we are editing it
  // so that we can use it to `update` the task when we are editing it, 
  // `cancel` the editing when we are done editing
  // and `delete` the task when we are done editing
  const [editingTask, setEditingTask] = useState(null);

  const workspacesQuery = useWorkspacesQuery();
  const workspaces = workspacesQuery.data?.workspaces ?? [];

  // here we are auto-picking the first workspace if none selected
  useEffect(() => {
    if (!workspaceId && workspaces.length > 0) {
      const first = workspaces[0]._id;
      setWorkspaceId(first);
      setStoredWorkspaceId(first);
    }
  }, [workspaceId, workspaces]);

  // here we are creating the list params for the tasks query
  const listParams = useMemo(
    () => ({ workspaceId, isArchived: "false", page: 1, limit: 50 }),
    [workspaceId],
  );

  // here we are creating the tasks query
  const tasksQuery = useTasksQuery(listParams);
  // here we are creating the create task mutation
  const createTaskMutation = useCreateTaskMutation(listParams);
  // here we are creating the update task mutation
  const updateTaskMutation = useUpdateTaskMutation(listParams);
  // here we are creating the archive task mutation
  const archiveTaskMutation = useArchiveTaskMutation(listParams);

  // here we are handling the workspace change
  const onWorkspaceChange = (e) => {
    const id = e.target.value;
    setWorkspaceId(id);
    setStoredWorkspaceId(id);
    setEditingTask(null);
  };

  // here we are getting the tasks from the tasks query
  // getting `data` from the `cache`, so it contains `optimistic`
  const tasks = tasksQuery.data?.tasks ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Tasks</h2>
          <p className="text-sm text-gray-600">Select a workspace to view and manage tasks.</p>
        </div>

        <div className="min-w-[220px]">
          <label className="block text-xs font-medium text-gray-700" htmlFor="workspace">
            Workspace
          </label>
          <select
            id="workspace"
            value={workspaceId}
            onChange={onWorkspaceChange}
            className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Select…</option>
            {workspaces.map((w) => (
              <option key={w._id} value={w._id}>
                {w.name}
              </option>
            ))}
          </select>
          {workspaceId ? (
            <div className="mt-2 text-right">
              <Link
                to={`/app/workspaces/${workspaceId}/settings`}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Workspace settings
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      {workspacesQuery.isLoading ? <p className="text-sm text-gray-600">Loading workspaces…</p> : null}

      {!workspacesQuery.isLoading && workspaces.length === 0 ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            You don&apos;t have any workspaces yet. Create one to start using tasks.
          </p>
          <CreateWorkspaceForm />
        </div>
      ) : null}

      {workspaceId ? (
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800">
            {editingTask ? "Edit task" : "Create task"}
          </h3>

          <div className="mt-3">
            <TaskForm
              mode={editingTask ? "edit" : "create"}
              workspaceId={workspaceId}
              initialTask={editingTask}
              isSubmitting={createTaskMutation.isPending || updateTaskMutation.isPending}
              onSubmit={(payload) => {
                if (editingTask) {
                  updateTaskMutation.mutate(payload, { onSuccess: () => setEditingTask(null) });
                } else {
                  createTaskMutation.mutate(payload);
                }
              }}
              serverError={
                createTaskMutation.error?.message ||
                updateTaskMutation.error?.message ||
                ""
              }
            />

            {editingTask ? (
              <button
                type="button"
                className="mt-3 text-sm text-gray-600 hover:text-gray-800"
                onClick={() => setEditingTask(null)}
              >
                Cancel editing
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* here we are displaying the tasks list if the workspace is selected */}
      {workspaceId ? (
        <div className="space-y-3">
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-medium">Archived tasks / Unarchive</p>
            <p className="mt-1 text-xs">
              Unarchive is not available yet because the backend doesn&apos;t expose an unarchive
              endpoint. Once backend supports it (e.g. <span className="font-mono">PATCH /api/v1/tasks/:id/unarchive</span>),
              we&apos;ll add an Archived tab here.
            </p>
          </div>
          {tasksQuery.isLoading ? <p className="text-sm text-gray-600">Loading tasks…</p> : null}
          {tasksQuery.isError ? (
            <p className="text-sm text-red-600">{tasksQuery.error?.message || "Failed to load tasks"}</p>
          ) : null}
          {!tasksQuery.isLoading && !tasksQuery.isError ? (
            <TaskList
              tasks={tasks}
              // here we are setting the editing task to the task when we are editing it
              onEdit={(t) => setEditingTask(t)}
              // here we are archiving the task when we are archiving it
              onArchive={(id) => archiveTaskMutation.mutate(id)}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
