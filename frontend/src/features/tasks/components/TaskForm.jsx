import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTaskSchema, updateTaskSchema } from "../schemas/taskSchemas.js";
import { LabelMultiSelect } from "../../labels/components/LabelMultiSelect.jsx";

/**
 * Reusable task form for create/edit.
 * - mode="create" requires workspace id
 * - mode="edit" requires initialTask + onSubmit({ taskId, patch })
 */
export function TaskForm({
  mode,
  workspaceId,
  initialTask,
  onSubmit,
  isSubmitting,
  serverError,
}) {
  const schema = mode === "edit" ? updateTaskSchema : createTaskSchema;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues:
      mode === "edit"
        ? {
            title: initialTask?.title ?? "",
            description: initialTask?.description ?? "",
            status: initialTask?.status ?? "todo",
            priority: initialTask?.priority ?? "medium",
            // It converts every `ID` in the array into a clean `String`.
            labels: Array.isArray(initialTask?.labels) ? initialTask.labels.map(String) : [],
          }
        : {
            title: "",
            description: "",
            status: "todo",
            priority: "medium",
            workspace: workspaceId ?? "",
            labels: [],
          },
  });

  // watch("labels"): This "subscribes" to the value of `labels` in the form state. 
  // Every time a label is `added` or `removed`, `watch` catches it so the UI can re-render. 
  // We store this in `selectedLabels`.
  const selectedLabels = watch("labels") ?? [];

  const submit = (values) => {
    if (mode === "edit") {
      onSubmit({
        taskId: initialTask._id,
        patch: values,
      });
      return;
    }

    onSubmit({ ...values, workspace: workspaceId });
    reset({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      workspace: workspaceId,
      labels: [],
    });
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-3">
      {serverError ? <p className="text-sm text-red-600">{serverError}</p> : null}

      <div>
        <label className="block text-sm font-medium text-gray-700" htmlFor={`${mode}-title`}>
          Title
        </label>
        <input
          id={`${mode}-title`}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          {...register("title")}
        />
        {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700" htmlFor={`${mode}-desc`}>
          Description
        </label>
        <textarea
          id={`${mode}-desc`}
          rows={3}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor={`${mode}-status`}>
            Status
          </label>
          <select
            id={`${mode}-status`}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            {...register("status")}
          >
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="blocked">Blocked</option>
            <option value="done">Done</option>
          </select>
          {errors.status && <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor={`${mode}-priority`}>
            Priority
          </label>
          <select
            id={`${mode}-priority`}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            {...register("priority")}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          {errors.priority && (
            <p className="mt-1 text-sm text-red-600">{errors.priority.message}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700" htmlFor={`${mode}-labels`}>
          Labels
        </label>
        <LabelMultiSelect
          workspaceId={workspaceId}
          selectedLabelIds={selectedLabels}   // This is the list of IDs from watch()
          // `setValue("labels", next)`: 
          // This is a manual update. When a user clicks a label in your dropdown, we manually tell React Hook Form: 
          // "Hey, update the 'labels' field with this `new` list of IDs."
          
          // `next`: This is the `new array of IDs` sent back by the `LabelMultiSelect` after a user toggles a label.
          // `shouldDirty: true`: This tells React Hook Form that the user has officially "touched" or changed the form. 
          // This is useful if you want to show a "You have unsaved changes" warning or enable a save button only when something actually changes.
          onChange={(next) => setValue("labels", next, { shouldDirty: true })}
          disabled={isSubmitting}
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isSubmitting ? "Saving…" : mode === "edit" ? "Save changes" : "Create task"}
      </button>
    </form>
  );
}

