import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createWorkspaceSchema } from "../schemas/workspaceSchemas.js";
import { useCreateWorkspaceMutation } from "../hooks/useCreateWorkspaceMutation.js";

export function CreateWorkspaceForm() {
  const createMutation = useCreateWorkspaceMutation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: "", description: "", visibility: "workspace" },
  });

  const onSubmit = (data) => {
    createMutation.mutate(data, {
      onSuccess: () => reset(),
      onError: (err) => {
        if (err?.fieldErrors && typeof err.fieldErrors === "object") {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            if (field && message) setError(field, { type: "server", message });
          });
        }
      },
    });
  };

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-800">Create a workspace</h3>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-3 space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="ws-name">
            Name
          </label>
          <input
            id="ws-name"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            {...register("name")}
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700" htmlFor="ws-desc">
            Description (optional)
          </label>
          <textarea
            id="ws-desc"
            rows={3}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            {...register("description")}
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {createMutation.isPending ? "Creating…" : "Create workspace"}
        </button>
      </form>
    </div>
  );
}

