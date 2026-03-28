import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useLabelsQuery } from "../hooks/useLabelsQuery.js";
import { createLabelSchema, updateLabelSchema } from "../schemas/labelSchemas.js";
import { useCreateLabelMutation, useDeleteLabelMutation, useUpdateLabelMutation } from "../hooks/useLabelMutations.js";
import { LabelBadge } from "./LabelBadge.jsx";

export function LabelManager({ workspaceId }) {
  const labelsQuery = useLabelsQuery({ workspaceId, search: "" });
  const createMutation = useCreateLabelMutation(workspaceId);
  const deleteMutation = useDeleteLabelMutation();
  const updateMutation = useUpdateLabelMutation();

  const [editingId, setEditingId] = useState("");
  const editingLabel = useMemo(() => {
    return labelsQuery.data?.labels?.find((l) => String(l._id ?? l.id) === editingId) ?? null;
  }, [labelsQuery.data, editingId]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(createLabelSchema),
    defaultValues: { name: "", color: "#3b82f6", description: "" },
  });

  const onCreate = (values) => {
    createMutation.mutate(
      {
        name: values.name,
        color: values.color || "#3b82f6",
        description: values.description || "",
        scope: "workspace",
      },
      {
        onSuccess: () => reset(),
        onError: (err) => {
          if (err?.fieldErrors) {
            Object.entries(err.fieldErrors).forEach(([field, message]) => {
              setError(field, { type: "server", message });
            });
          }
        },
      },
    );
  };

  const editForm = useForm({
    resolver: zodResolver(updateLabelSchema),
    defaultValues: { name: "", color: "", description: "" },
  });

  useEffect(() => {
    if (editingLabel) {
      editForm.reset({
        name: editingLabel.name ?? "",
        color: editingLabel.color ?? "#3b82f6",
        description: editingLabel.description ?? "",
      });
    }
  }, [editingLabel, editForm]);

  const onUpdate = (values) => {
    if (!editingLabel) return;
    updateMutation.mutate(
      {
        labelId: editingLabel._id ?? editingLabel.id,
        patch: {
          name: values.name,
          color: values.color,
          description: values.description || "",
        },
      },
      {
        onSuccess: () => setEditingId(""),
      },
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">Labels</h3>
        <p className="mt-1 text-xs text-gray-500">Workspace labels help categorize tasks.</p>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h4 className="text-sm font-semibold text-gray-800">Create label</h4>
        <form onSubmit={handleSubmit(onCreate)} className="mt-3 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700">Name</label>
            <input
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              {...register("name")}
            />
            {errors.name ? <p className="mt-1 text-xs text-red-600">{errors.name.message}</p> : null}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700">Color (hex)</label>
            <input
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              {...register("color")}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700">Description</label>
            <input
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              {...register("description")}
            />
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {createMutation.isPending ? "Creating…" : "Create"}
          </button>
        </form>
      </div>

      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <h4 className="text-sm font-semibold text-gray-800">Your labels</h4>
        {labelsQuery.isLoading ? <p className="mt-3 text-sm text-gray-600">Loading…</p> : null}
        {labelsQuery.isError ? (
          <p className="mt-3 text-sm text-red-600">{labelsQuery.error?.message || "Failed to load labels"}</p>
        ) : null}

        {!labelsQuery.isLoading && !labelsQuery.isError ? (
          <div className="mt-3 space-y-3">
            {labelsQuery.data?.labels?.length ? (
              labelsQuery.data.labels.map((l) => {
                const id = String(l._id ?? l.id);
                const isEditing = id === editingId;

                return (
                  <div key={id} className="rounded-md border border-gray-100 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <LabelBadge label={l} />
                          <p className="text-sm font-medium text-gray-800">{l.name}</p>
                        </div>
                        {l.description ? <p className="mt-1 text-xs text-gray-600">{l.description}</p> : null}
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(id)}
                          className="rounded-md border px-2 py-1 text-xs hover:bg-gray-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(id)}
                          className="rounded-md border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* You are seeing `two` different ways to use the `useForm` hook in the same file. One uses `destructuring`, and the other uses `object property access`. */}
                    {/* `The Reason`: You cannot destructure `two` hooks that have the `same` function names in the `same` component. If you `destructured` both, you would have `two` variables named `register` and `two` named `handleSubmit`, which would `crash` your code. */}
                    {isEditing ? (
                      <form
                        onSubmit={editForm.handleSubmit(onUpdate)}
                        className="mt-3 grid gap-2 sm:grid-cols-3"
                      >
                        <input
                          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
                          placeholder="Name"
                          {...editForm.register("name")}
                        />
                        <input
                          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
                          placeholder="Color"
                          {...editForm.register("color")}
                        />
                        <input
                          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
                          placeholder="Description"
                          {...editForm.register("description")}
                        />
                        <div className="sm:col-span-3 flex gap-2">
                          <button
                            type="submit"
                            disabled={updateMutation.isPending}
                            className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                          >
                            {updateMutation.isPending ? "Saving…" : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId("")}
                            className="rounded-md border px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-gray-600">No labels yet.</p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}



// Notes:
// The `useEffect` - How data gets into the Edit form
// Since the `Edit form` is hidden until you click "Edit," we use a `useEffect` to fill the `inputs`:
// 1. You click "Edit" 
// 2. `setEditingId(id)` runs.
// 3. `editingLabel` is calculated using `useMemo`.
// 4. The `useEffect` sees `editingLabel` has changed and calls `editForm.reset(editingLabel)`.
// 5. `reset()` fills all the `editForm.register` inputs with the `existing` label's data.


