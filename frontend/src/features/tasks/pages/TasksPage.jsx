import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspacesQuery } from "../../workspace/hooks/useWorkspacesQuery.js";
import { CreateWorkspaceForm } from "../../workspace/components/CreateWorkspaceForm.jsx";
import { useTasksQuery } from "../hooks/useTasksQuery.js";
import { useCreateTaskMutation } from "../hooks/useCreateTaskMutation.js";
import { useUpdateTaskMutation } from "../hooks/useUpdateTaskMutation.js";
import { useArchiveTaskMutation } from "../hooks/useArchiveTaskMutation.js";
import { useUnarchiveTaskMutation } from "../hooks/useUnarchiveTaskMutation.js";
import { TaskForm } from "../components/TaskForm.jsx";
import { TaskList } from "../components/TaskList.jsx";
import { TaskBoard } from "../components/TaskBoard.jsx";
import { useLabelsQuery } from "../../labels/hooks/useLabelsQuery.js";
import { LabelMultiSelect } from "../../labels/components/LabelMultiSelect.jsx";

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

function getStoredTasksView() {
  try {
    const v = localStorage.getItem("tma.tasksView") || "";
    return v === "kanban" || v === "list" ? v : "list"; // safe default
  } catch {
    return "list";
  }
}

function setStoredTasksView(view) {
  try {
    localStorage.setItem("tma.tasksView", view);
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
  const [filterLabelIds, setFilterLabelIds] = useState([]);
  const [viewMode, setViewMode] = useState(getStoredTasksView());
  const [showArchived, setShowArchived] = useState(false);

  const workspacesQuery = useWorkspacesQuery();
  const workspaces = workspacesQuery.data?.workspaces ?? [];

  const labelsQuery = useLabelsQuery({ workspaceId, search: "" });
  const labels = labelsQuery.data?.labels ?? [];
  const labelsById = useMemo(() => {
    const map = {};
    for (const l of labels) {
      map[String(l._id ?? l.id)] = l;
    }
    return map;
  }, [labels]);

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
  const archivedListParams = useMemo(
    () => ({ workspaceId, isArchived: "true", page: 1, limit: 50 }),
    [workspaceId],
  );

  // here we are creating the tasks query
  const tasksQuery = useTasksQuery(listParams);
  const archivedTasksQuery = useTasksQuery(archivedListParams);
  // here we are creating the create task mutation
  const createTaskMutation = useCreateTaskMutation(listParams);
  // here we are creating the update task mutation
  const updateTaskMutation = useUpdateTaskMutation(listParams);
  // here we are creating the archive task mutation
  const archiveTaskMutation = useArchiveTaskMutation(listParams);
  const unarchiveTaskMutation = useUnarchiveTaskMutation(archivedListParams, listParams);

  // here we are handling the workspace change
  const onWorkspaceChange = (e) => {
    const id = e.target.value;
    setWorkspaceId(id);
    setStoredWorkspaceId(id);
    setEditingTask(null);
    setFilterLabelIds([]);
  };

  const onChangeView = (next) => {
    setViewMode(next);
    setStoredTasksView(next);
  };

  // here we are getting the tasks from the tasks query
  // getting `data` from the `cache`, so it contains `optimistic`
  const tasks = tasksQuery.data?.tasks ?? [];
  const archivedTasks = archivedTasksQuery.data?.tasks ?? [];
  const filteredTasks = useMemo(() => {
    if (!filterLabelIds?.length) return tasks;
    const filterSet = new Set(filterLabelIds.map(String));
    return tasks.filter((t) => (t.labels ?? []).some((id) => filterSet.has(String(id))));
  }, [tasks, filterLabelIds]);

  const filteredArchivedTasks = useMemo(() => {
    if (!filterLabelIds?.length) return archivedTasks;
    const filterSet = new Set(filterLabelIds.map(String));
    return archivedTasks.filter((t) => (t.labels ?? []).some((id) => filterSet.has(String(id))));
  }, [archivedTasks, filterLabelIds]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Tasks</h2>
          <p className="text-sm text-gray-600">Select a workspace to view and manage tasks.</p>
        </div>

        <div className="min-w-[220px] space-y-3">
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

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onChangeView("list")}
              className={`rounded-md border px-2 py-1 text-xs font-medium ${
                viewMode === "list" ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => onChangeView("kanban")}
              className={`rounded-md border px-2 py-1 text-xs font-medium ${
                viewMode === "kanban" ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              Kanban
            </button>
          </div>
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
          <div className="rounded-lg border bg-white p-3 shadow-sm">
            <p className="text-sm font-medium text-gray-800">Filter by labels</p>
            <div className="mt-2">
              <LabelMultiSelect
                workspaceId={workspaceId}
                selectedLabelIds={filterLabelIds}
                onChange={setFilterLabelIds}
                disabled={tasksQuery.isLoading}
                labelPrefix="filter"
              />
            </div>
            {filterLabelIds.length ? (
              <button
                type="button"
                className="mt-2 text-xs font-medium text-blue-600 hover:underline"
                onClick={() => setFilterLabelIds([])}
              >
                Clear label filter
              </button>
            ) : null}
          </div>

          <div className="flex items-center justify-between rounded-md border bg-white p-3">
            <div>
              <p className="text-sm font-medium text-gray-800">View</p>
              <p className="text-xs text-gray-500">Switch between active and archived tasks.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                className={`rounded-md border px-2 py-1 text-xs font-medium ${
                  !showArchived ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setShowArchived(true)}
                className={`rounded-md border px-2 py-1 text-xs font-medium ${
                  showArchived ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Archived
              </button>
            </div>
          </div>

          {showArchived ? (
            <>
              {archivedTasksQuery.isLoading ? <p className="text-sm text-gray-600">Loading archived tasks…</p> : null}
              {archivedTasksQuery.isError ? (
                <p className="text-sm text-red-600">
                  {archivedTasksQuery.error?.message || "Failed to load archived tasks"}
                </p>
              ) : null}
              {!archivedTasksQuery.isLoading && !archivedTasksQuery.isError ? (
                <div className="space-y-3">
                  <p className="text-xs text-gray-500">
                    Archived tasks are read-only here. Unarchive to bring them back to Active.
                  </p>
                  <TaskList
                    tasks={filteredArchivedTasks}
                    onEdit={() => {}}
                    onArchive={(id) => unarchiveTaskMutation.mutate(id)}
                    labelsById={labelsById}
                  />
                </div>
              ) : null}
            </>
          ) : (
            <>
              {tasksQuery.isLoading ? <p className="text-sm text-gray-600">Loading tasks…</p> : null}
              {tasksQuery.isError ? (
                <p className="text-sm text-red-600">{tasksQuery.error?.message || "Failed to load tasks"}</p>
              ) : null}
              {!tasksQuery.isLoading && !tasksQuery.isError ? (
            <div>
              {filterLabelIds.length ? (
                <p className="mb-3 text-xs text-amber-700">
                  Drag & drop reorder is disabled while a label filter is active.
                </p>
              ) : null}

              {viewMode === "list" ? (
                <div className="space-y-3">
                  <p className="text-xs text-gray-500">Tip: Switch to Kanban for drag & drop status + order.</p>
                  <TaskList
                    tasks={filteredTasks}
                    onEdit={(t) => setEditingTask(t)}
                    onArchive={(id) => archiveTaskMutation.mutate(id)}
                    labelsById={labelsById}
                  />
                </div>
              ) : (
                <TaskBoard
                  tasks={filteredTasks}
                  workspaceId={workspaceId}
                  listParams={listParams}
                  labelsById={labelsById}
                  onEdit={(t) => setEditingTask(t)}
                  onArchive={(id) => archiveTaskMutation.mutate(id)}
                  dndEnabled={!filterLabelIds.length && !tasksQuery.isLoading}
                />
              )}
            </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
