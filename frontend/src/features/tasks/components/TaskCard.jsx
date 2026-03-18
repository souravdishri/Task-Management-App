import { Link } from "react-router-dom";

export function TaskCard({ task, onEdit, onArchive }) {
  return (
    <div
      className={`rounded-lg border bg-white p-4 shadow-sm ${task.optimistic ? "opacity-70" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">{task.title}</h3>
          {task.description ? (
            <p className="mt-1 text-sm text-gray-600">{task.description}</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-600">
            <span className="rounded-full bg-gray-100 px-2 py-1">status: {task.status}</span>
            <span className="rounded-full bg-gray-100 px-2 py-1">priority: {task.priority}</span>
          </div>
        </div>

        <div className="flex gap-2">
          <Link
            to={`/app/tasks/${task._id}`}
            className="rounded-md border px-2 py-1 text-sm text-gray-700 hover:bg-gray-50"
          >
            View
          </Link>
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="rounded-md border px-2 py-1 text-sm text-gray-700 hover:bg-gray-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onArchive(task._id)}
            className="rounded-md border border-red-200 px-2 py-1 text-sm text-red-700 hover:bg-red-50"
          >
            Archive
          </button>
        </div>
      </div>
    </div>
  );
}

