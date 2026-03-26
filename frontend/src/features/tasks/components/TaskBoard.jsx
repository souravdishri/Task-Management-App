import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { reorderTasksApi, updateTaskStatusApi } from "../api/tasksApi.js";
import { taskKeys } from "../hooks/useTasksQuery.js";

import { TaskCard } from "./TaskCard.jsx";

const STATUSES = ["todo", "in_progress", "blocked", "done"];

function sortByOrderThenCreatedAt(a, b) {
  const ao = Number(a.order ?? 0);
  const bo = Number(b.order ?? 0);
  if (ao !== bo) return ao - bo;
  const ad = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const bd = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  return ad - bd;
}

export function TaskBoard({
  tasks,
  workspaceId,
  listParams,
  labelsById,
  onEdit,
  onArchive,
  dndEnabled = true,
}) {
  const qc = useQueryClient();
  const [isMoving, setIsMoving] = useState(false);
  const [draggingId, setDraggingId] = useState("");

  const tasksByStatus = useMemo(() => {
    const map = {};
    for (const s of STATUSES) map[s] = [];
    for (const t of tasks ?? []) {
      const s = t.status ?? "todo";
      if (!map[s]) map[s] = [];
      map[s].push(t);
    }
    for (const s of Object.keys(map)) {
      map[s].sort(sortByOrderThenCreatedAt);
    }
    return map;
  }, [tasks]);

  const handleMove = async ({ taskId, fromStatus, toStatus, beforeTaskId }) => {
    if (!dndEnabled || isMoving) return;
    if (!taskId || !fromStatus || !toStatus) return;
    if (fromStatus === toStatus && beforeTaskId === taskId) return;

    const prevData = qc.getQueryData(taskKeys.list(listParams));
    const prevTasks = prevData?.tasks ?? [];
    if (!prevTasks.length) return;

    const nextTasks = prevTasks.map((t) => ({ ...t }));
    const moved = nextTasks.find((t) => String(t._id) === String(taskId));
    if (!moved) return;

    // Build ordered lists without the moved task
    const fromGroup = nextTasks
      .filter((t) => t.status === fromStatus && String(t._id) !== String(taskId))
      .sort(sortByOrderThenCreatedAt);
    const toGroup = nextTasks
      .filter((t) => t.status === toStatus && String(t._id) !== String(taskId))
      .sort(sortByOrderThenCreatedAt);

    const targetBeforeIndex =
      beforeTaskId && toStatus === (toStatus ?? "")
        ? beforeTaskId
          ? toGroup.findIndex((t) => String(t._id) === String(beforeTaskId))
          : toGroup.length
        : toGroup.length;

    const insertIndex =
      targetBeforeIndex >= 0 && targetBeforeIndex <= toGroup.length
        ? targetBeforeIndex
        : toGroup.length;

    let newFromGroup = fromGroup;
    let newToGroup = null;

    if (fromStatus === toStatus) {
      // Moving inside the same column
      newToGroup = [...toGroup.slice(0, insertIndex), moved, ...toGroup.slice(insertIndex)];
      newFromGroup = newToGroup; // affected status is the same
    } else {
      moved.status = toStatus;
      newToGroup = [...toGroup.slice(0, insertIndex), moved, ...toGroup.slice(insertIndex)];
    }

    // Apply new order values
    const affectedTasks =
      fromStatus === toStatus ? newToGroup : [...newFromGroup, ...newToGroup];

    // When moving across columns, fromStatus affected tasks are only those in fromGroup
    // (without moved). When moving within a column, affectedTasks === newToGroup.
    affectedTasks.forEach((t) => {
      const idx = affectedTasks.findIndex((x) => String(x._id) === String(t._id));
      const target = nextTasks.find((x) => String(x._id) === String(t._id));
      if (target) target.order = idx;
    });

    // For cross-column: also set moved order based on its index inside newToGroup
    if (fromStatus !== toStatus) {
      newFromGroup.forEach((t, idx) => {
        const target = nextTasks.find((x) => String(x._id) === String(t._id));
        if (target) target.order = idx;
      });
      newToGroup.forEach((t, idx) => {
        const target = nextTasks.find((x) => String(x._id) === String(t._id));
        if (target) target.order = idx;
      });
    }

    // Optimistic update
    qc.setQueryData(taskKeys.list(listParams), { tasks: nextTasks });

    setIsMoving(true);
    try {
      // If column changed, update status first
      if (fromStatus !== toStatus) {
        await updateTaskStatusApi({ taskId, status: toStatus });
      }

      const reorderList = fromStatus === toStatus ? newToGroup : [...newFromGroup, ...newToGroup];
      const orders = reorderList.map((t, idx) => ({ taskId: t._id, order: idx }));
      await reorderTasksApi({ workspaceId, items: orders });

      // Ensure perfect sync
      await qc.invalidateQueries({ queryKey: taskKeys.list(listParams) });
    } catch (e) {
      // rollback on any failure (401 handled by axios interceptor, but still safe)
      qc.setQueryData(taskKeys.list(listParams), prevData);
      throw e;
    } finally {
      setIsMoving(false);
      setDraggingId("");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {STATUSES.map((status) => {
        const colTasks = tasksByStatus[status] ?? [];

        return (
          <div
            key={status}
            className="rounded-lg border bg-white p-3 shadow-sm"
            onDragOver={(e) => {
              if (!dndEnabled) return;
              e.preventDefault();
            }}
            onDrop={(e) => {
              if (!dndEnabled) return;
              e.preventDefault();
              let payload = null;
              try {
                payload = JSON.parse(e.dataTransfer.getData("application/json"));
              } catch {
                payload = null;
              }
              if (!payload) return;
              handleMove({
                taskId: payload.taskId,
                fromStatus: payload.fromStatus,
                toStatus: status,
                beforeTaskId: null,
              });
            }}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800">
                {status === "in_progress" ? "In progress" : status.replace("_", " ")}
              </p>
              <span className="text-xs text-gray-500">{colTasks.length}</span>
            </div>

            <div className="mt-3 space-y-3 min-h-[120px]">
              {colTasks.length ? null : (
                <div className="rounded-md border border-dashed p-3 text-xs text-gray-500">
                  Drop here
                </div>
              )}

              {colTasks.map((t) => {
                const isDragging = draggingId && String(t._id) === String(draggingId);

                return (
                  <div
                    key={t._id}
                    draggable={dndEnabled && !isMoving}
                    onDragStart={(e) => {
                      if (!dndEnabled || isMoving) return;
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData(
                        "application/json",
                        JSON.stringify({ taskId: t._id, fromStatus: status }),
                      );
                      setDraggingId(t._id);
                    }}
                    onDragEnd={() => setDraggingId("")}
                    onDragOver={(e) => {
                      if (!dndEnabled) return;
                      e.preventDefault();
                    }}
                    onDrop={(e) => {
                      if (!dndEnabled) return;
                      e.preventDefault();
                      let payload = null;
                      try {
                        payload = JSON.parse(e.dataTransfer.getData("application/json"));
                      } catch {
                        payload = null;
                      }
                      if (!payload) return;
                      handleMove({
                        taskId: payload.taskId,
                        fromStatus: payload.fromStatus,
                        toStatus: status,
                        beforeTaskId: t._id,
                      });
                    }}
                    className={isDragging ? "opacity-60" : ""}
                  >
                    <TaskCard task={t} onEdit={onEdit} onArchive={onArchive} labelsById={labelsById} />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

