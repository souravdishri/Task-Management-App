import { TaskCard } from "./TaskCard.jsx";

export function TaskList({ tasks, onEdit, onArchive }) {
  if (!tasks?.length) {
    return <p className="text-sm text-gray-600">No tasks yet.</p>;
  }

  return (
    <div className="space-y-3">
      {tasks.map((t) => (
        <TaskCard key={t._id} task={t} onEdit={onEdit} onArchive={onArchive} />
      ))}
    </div>
  );
}

