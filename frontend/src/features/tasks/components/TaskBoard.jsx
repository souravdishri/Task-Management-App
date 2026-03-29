import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { reorderTasksApi, updateTaskStatusApi } from "../api/tasksApi.js";
import { taskKeys } from "../hooks/useTasksQuery.js";

import { TaskCard } from "./TaskCard.jsx";

const STATUSES = ["todo", "in_progress", "blocked", "done"];

function sortByOrderThenCreatedAt(a, b) {
  const ao = Number(a.order ?? 0);
  const bo = Number(b.order ?? 0);
  // It compares the `orders`. If they are `different`, it subtracts `bo` from `ao`.
  // If result is `negative`, `a` comes first.
  // If result is `positive`, `b` comes first.
  // If they are the same, the function skips this step and moves to the next. 
  if (ao !== bo) return ao - bo;
  // `new Date(...).getTime()`: If the orders are `identical`, this part runs. It converts createdAt `strings` into `numeric timestamps (milliseconds)`.
  // `? ... : 0`: If createdAt is `missing`, it defaults to a time of `0` (equivalent to January 1, 1970).
  // `return ad - bd;`: Sorts by date in `ascending` order (`older` dates come first).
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

  // It transforms an array like 
  // `[task1, task2]` into an object like: 
  // { "todo": [task1],"in_progress": [task2] }
  const tasksByStatus = useMemo(() => {
    const map = {};
    for (const s of STATUSES) map[s] = [];
    for (const t of tasks ?? []) {
      const s = t.status ?? "todo";
      if (!map[s]) map[s] = [];
      map[s].push(t);   // Pushing to a `Key` that contains an `Array`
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

    // This variable finds the `exact position` in the new column where you dropped the task.
    const targetBeforeIndex =
      beforeTaskId && toStatus === (toStatus ?? "")
        ? beforeTaskId
          ? toGroup.findIndex((t) => String(t._id) === String(beforeTaskId))
          : toGroup.length
        : toGroup.length;

    // This is a safety check to make sure the math doesn't break the array.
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
      const idx = affectedTasks.findIndex((x) => String(x._id) === String(t._id));    // is just a way to say: "Keep looking through the list until the ID matches the one I'm holding."
      const target = nextTasks.find((x) => String(x._id) === String(t._id));
      if (target) target.order = idx;
    });

    // Alternative: (Smater way)
    // The 'idx' is built-in as the second parameter!
    // affectedTasks.forEach((t, idx) => {
    //   // Now we don't need findIndex at all.
    //   const target = nextTasks.find((x) => String(x._id) === String(t._id));
    //   if (target) target.order = idx;
    // });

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




/* Notes:

This TaskBoard component creates a Kanban Board (like Trello). It allows users to drag tasks between columns (Status) and reorder them within a column.
------------------------------
1. The Logic Flow (Step-by-Step)
Step A: Preparation (The "Sort")
Before showing anything, the code takes a flat list of tasks and groups them by status (todo, in_progress, etc.). It sorts them using a custom order property so they appear in the correct sequence.
Step B: The User Action (Drag & Drop)
When a user picks up a task, the browser "remembers" the Task ID and which column it came from. When they drop it, the handleMove function kicks in.
Step C: The "Fake" Success (Optimistic Update)
Instead of waiting for the server (which is slow), the code immediately calculates what the new list should look like. It moves the task in the local React Query cache. This makes the UI feel "instant."
Step D: The "Real" Work (API Calls)
In the background, the code tells the server:

   1. "Change this task's status to the new column."
   2. "Update the order numbers for all affected tasks."

Step E: The Cleanup
If the server says "OK," the UI stays as is. If the server fails, the code rolls back the UI to how it looked before the drag.
------------------------------
2. Code Explanation & PropertiesThe Sorting Function: sortByOrderThenCreatedAt
Tasks aren't random. This logic says:

* First, compare the order number (0, 1, 2...).
* If two tasks have the same order, put the older one (by createdAt) first.

The Grouping: tasksByStatus (using useMemo)
It transforms an array like [task1, task2] into an object like:

{
  "todo": [task1],
  "in_progress": [task2]
}

Using useMemo ensures this "heavy" grouping only happens when the tasks actually change.
The Heavy Lifter: handleMove
This is the core logic. It accepts:

* taskId: Which task is moving.
* fromStatus / toStatus: The source and destination columns.
* beforeTaskId: Where in the new list it was dropped (used for specific ordering).

Inside handleMove, it calculates the insertIndex. It uses .slice() to cut the existing list and "sandwich" the moved task into its new position.
The "Optimistic" Cache Update: qc.setQueryData
This is why the board feels fast. It updates the global taskKeys.list cache directly. The TaskCard will move visually before the API even finishes.
------------------------------
3. HTML / JSX Properties to Know

* draggable={true}: A standard HTML attribute that lets the browser know this element can be picked up.
* onDragStart: Runs when you click and pull. It uses e.dataTransfer.setData to "carry" the Task ID as you move your mouse.
* onDragOver: You must call e.preventDefault() here, or the browser will block the drop (this is a weird old browser rule).
* onDrop: This is where the magic happens. It reads the data carried from onDragStart and calls our handleMove logic.

4. Summary of State

* isMoving: A "lock." While the API is saving, we disable dragging so the user doesn't get ahead of the server.
* draggingId: Tracks which task is currently in the air. We use this to make the "ghost" task look different (e.g., lower opacity).




To understand the Reordering Logic, imagine each column is a physical stack of papers. When you move a task, you aren't just moving one item; you are shifting the "rank" (the order number) of every other paper in that stack.
Here is the step-by-step breakdown of how the code calculates exactly where to "slot" the task.
------------------------------
1. targetBeforeIndex (The "Landing Spot")
This variable finds the exact position in the new column where you dropped the task.

const targetBeforeIndex =
  beforeTaskId && toStatus === (toStatus ?? "")
    ? toGroup.findIndex((t) => String(t._id) === String(beforeTaskId))
    : toGroup.length;


* The Logic: "Did I drop this task on top of another specific task?"
* If Yes: It finds the index of that specific task (beforeTaskId). If you drop it on Task #3, the index is 2.
* If No: If you just dropped it into the empty space at the bottom of the column, it sets the index to the end of the list (toGroup.length).

2. insertIndex (The "Safe Slot")
This is a safety check to make sure the math doesn't break the array.

const insertIndex =
  targetBeforeIndex >= 0 && targetBeforeIndex <= toGroup.length
    ? targetBeforeIndex
    : toGroup.length;


* The Logic: "Is the landing spot we found actually inside the list?"
* What it does: It ensures the number is between 0 and the total count. If something went wrong with the drag math, it defaults to putting the task at the very bottom.

3. The if (fromStatus === toStatus) Condition
This handles the two different "modes" of dragging.
Case A: Moving inside the SAME column (Reordering)

if (fromStatus === toStatus) {
  newToGroup = [...toGroup.slice(0, insertIndex), moved, ...toGroup.slice(insertIndex)];
  newFromGroup = newToGroup; 
}


* The Logic: You are just changing the rank.
* The Math: It takes the list, cuts it at the insertIndex, drops the moved task in the middle, and glues it back together.
* Why newFromGroup = newToGroup? Because the "Starting Column" and "Ending Column" are the same physical list.

Case B: Moving to a DIFFERENT column (Switching Status)

else {
  moved.status = toStatus; // 1. Update the status string
  newToGroup = [...toGroup.slice(0, insertIndex), moved, ...toGroup.slice(insertIndex)];
}


* The Logic: The task is "leaving" one group and "joining" another.
* The Action: It physically changes the status property on the task object itself before sliding it into the new group's array.

4. Updating the .order (The "Re-ranking")
After the move, the indices of the tasks in the array have changed. The code now needs to tell the database: "Task A is now #1, Task B is now #2."

affectedTasks.forEach((t) => {
  const idx = affectedTasks.findIndex((x) => String(x._id) === String(t._id));
  const target = nextTasks.find((x) => String(x._id) === String(t._id));
  if (target) target.order = idx;
});


* The Logic: It loops through every task that was touched by the move.
* The Assignment: It looks at where that task sits in the new array and assigns that number to its .order property.
* Result: If you moved a task to the top, its .order becomes 0. The task that was previously 0 now becomes 1.

------------------------------
Summary of the Flow:

   1. Find the "Before" Task: Where did the user drop it?
   2. Calculate the Index: Convert that "Before" task into a number (e.g., Position 2).
   3. Slice and Dice: Use .slice() to remove the task from its old spot and "inject" it into the new spot.
   4. Re-number: Go through the resulting list and give everyone a new order number from 0 to X.
   5. Save: Send that new list of order numbers to the server.



This part of the code is the "Renumbering Machine." Its job is to look at the new visual order on your screen and assign a matching number (0, 1, 2...) to each task so the database knows the new sequence.
Here is the "easy way" breakdown:
1. What "Holds" What?

* affectedTasks: This is a small, temporary list containing only the tasks in the column(s) you just touched. They are already in the correct visual order because of the .slice() and ... (spread) logic you did earlier.
* nextTasks: This is the "Master List" of every single task in your workspace.
* idx: This is the Position Number (0, 1, 2, etc.) of a task inside that new visual order.
* target: This is the specific task found inside the Master List that needs its order updated.

------------------------------
2. The Step-by-Step Logic
Imagine you have a stack of 3 tasks in a column. You move Task C to the top.
The Loop (forEach):
It looks at every task in the column one by one.
The Comparison (findIndex):

const idx = affectedTasks.findIndex((x) => String(x._id) === String(t._id));


* What it does: It asks, "Hey, Task A, where are you sitting in this new list?"
* The Result: If Task A is now at the top, idx becomes 0. If it's second, idx becomes 1.

The Update (target.order = idx):

const target = nextTasks.find((x) => String(x._id) === String(t._id));if (target) target.order = idx;


* What it does: It finds Task A inside the Master List (nextTasks) and says, "Update your order property to 0."
* Why? Because nextTasks is what gets sent to the server. We need to make sure the Master List reflects the new numbers we just calculated.

------------------------------
3. Summary of "Comparing with What"

* It compares the ID of the task in the loop (t._id) with the IDs of tasks in the lists (x._id).
* It uses String() to make sure it doesn't fail if one ID is a "string" and the other is an "object ID" (common in MongoDB).

In Plain English:
"Look at the new pile of tasks. For every task in that pile, find its rank (0, 1, 2...) and save that rank number into the task's data so the server knows exactly where it belongs."




*/

