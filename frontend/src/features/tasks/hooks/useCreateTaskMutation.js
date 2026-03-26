import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTaskApi } from "../api/tasksApi.js";
import { taskKeys } from "./useTasksQuery.js";

export function useCreateTaskMutation(paramsForList) {
  const qc = useQueryClient();

  return useMutation({
    // Parameters: It accepts the `variables` (the task data) you pass when you call .mutate(taskData).
    mutationFn: createTaskApi,
    /*
    `onMutate`: Parameters: (newTask)
    What it does: 
    steps:
    1.`Cancels` active fetches so they don't overwrite your "fake" data.
    2.`Saves` a snapshot of the current data (the prev variable) in case things go wrong.
    3.`Updates` the Cache: It manually adds a tempTask to the list so the user sees it instantly.
    `Returns`: An object (containing prev and tempId) that gets passed to the next steps as context.
    */
    onMutate: async (newTask) => {
      await qc.cancelQueries({ queryKey: taskKeys.list(paramsForList) });

      const prev = qc.getQueryData(taskKeys.list(paramsForList));

      // Optimistic: add temp task at top
      const tempTask = {
        _id: `temp-${Date.now()}`,
        title: newTask.title,
        description: newTask.description ?? "",
        status: newTask.status ?? "todo",
        priority: newTask.priority ?? "medium",
        labels: Array.isArray(newTask.labels) ? newTask.labels : [],
        workspace: newTask.workspace,
        createdAt: new Date().toISOString(),
        optimistic: true,
      };

      // Updates the Cache: It manually adds a `tempTask` to the list so the user sees it instantly.
      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const oldTasks = old?.tasks ?? [];
        return { tasks: [tempTask, ...oldTasks] };
      });

      // Returns: An object (containing `prev` and `tempId`) that gets passed to the `next steps` as `context`.
      return { prev, tempId: tempTask._id };
    },
    /* `onError`: Parameters: (error, variables, context)

    - `error`: The error object that was thrown by the mutation.
    - `variables`: The variables that were passed to the mutation.
    - `context`: The context object that was returned by the onMutate step.
    - `ctx?.prev`: The snapshot of the current data that was saved in the onMutate step.
    
    // steps: 
    // `context` is used to rollback the changes if the mutation fails
    // `ctx?.prev` is the snapshot of the current data that was saved in the onMutate step
    // if the `mutation fails`, we roll back the changes by setting the query data to the previous data
    // so that the user sees the previous data again
    // and we don't lose any data
    */
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(taskKeys.list(paramsForList), ctx.prev);
    },
    /* `onSuccess`: Parameters: (data, variables, context)
    - `data`: The actual response from your `server` (the real task with a real ID).
    - `variables`: The variables that were passed to the mutation.
    - `context`:  Contains that `tempId` we created in `onMutate`.
    - `ctx?.tempId`: The id of the temporary task that was added to the list.
    
    // steps: 
    // `data.task` is the actual response from your server (the real task with a real ID).
    // `ctx?.tempId` is the id of the temporary task that was added to the list
    // if the `mutation succeeds`, we replace the temporary task with the real task
    // so that the user sees the real task instead of the temporary task
    // and we don't lose any data
    */
    onSuccess: (data, _vars, ctx) => {
      // Replace temp with real task
      qc.setQueryData(taskKeys.list(paramsForList), (old) => {
        const oldTasks = old?.tasks ?? [];
        const replaced = oldTasks.map((t) => (t._id === ctx?.tempId ? data.task : t));
        return { tasks: replaced };
      });
    },
    /* `onSettled`: Parameters: (data, error, variables, context)
    - `data`: The actual response from your `server` (the real task with a real ID).
    - `error`: The error object that was thrown by the mutation.
    - `variables`: The variables that were passed to the mutation.
    - `context`:  Contains that `tempId` we created in `onMutate`.
    
    // `What it does`: Runs `whether it succeeded or failed`. 
    // It calls `invalidateQueries`, which tells React Query to re-fetch from the server one last time just to make sure the local UI is perfectly in sync with the database.
    */
    onSettled: () => {
      qc.invalidateQueries({ queryKey: taskKeys.list(paramsForList) });
    },
  });
}

