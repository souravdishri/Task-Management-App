/**
 * Small label chip for displaying a label with its color.
 * Expects label object shape: { _id, name, color } or { id, ... }.
 */
export function LabelBadge({ label }) {
  const id = label?._id ?? label?.id;
  const name = label?.name ?? "Unknown";
  const color = label?.color ?? "#3b82f6";

  return (
    <span
      key={id}
      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: `${color}22`,
        color,
        border: `1px solid ${color}44`,
      }}
      title={name}
    >
      {name}
    </span>
  );
}

