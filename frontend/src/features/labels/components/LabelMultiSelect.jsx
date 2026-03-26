import { useEffect, useMemo, useState } from "react";
import { useLabelsQuery } from "../hooks/useLabelsQuery.js";
import { LabelBadge } from "./LabelBadge.jsx";

/**
 * Multi-select for label IDs.
 * - Fetches labels for the given workspaceId
 * - Supports server-side search via backend (?search=...)
 */
export function LabelMultiSelect({
  workspaceId,
  selectedLabelIds,
  onChange,
  labelPrefix = "labels",
  disabled = false,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const labelsQuery = useLabelsQuery({ workspaceId, search: debouncedSearch.trim() || "" });
  const labels = labelsQuery.data?.labels ?? [];

  const selectedSet = useMemo(() => {
    const s = new Set();
    (selectedLabelIds ?? []).forEach((id) => s.add(String(id)));
    return s;
  }, [selectedLabelIds]);

  const toggle = (labelId) => {
    const id = String(labelId);
    const current = Array.isArray(selectedLabelIds) ? selectedLabelIds : [];

    if (selectedSet.has(id)) {
      onChange(current.filter((x) => String(x) !== id));
    } else {
      onChange([...current, id]);
    }
  };

  return (
    <div className="space-y-2">
      <input
        className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        placeholder="Search labels..."
        disabled={disabled}
      />

      {labelsQuery.isLoading ? <p className="text-xs text-gray-500">Loading labels…</p> : null}
      {labelsQuery.isError ? (
        <p className="text-xs text-red-600">{labelsQuery.error?.message || "Failed to load labels"}</p>
      ) : null}

      {!labelsQuery.isLoading && !labelsQuery.isError ? (
        <div className="max-h-48 overflow-auto rounded-md border border-gray-100 p-2">
          {labels.length ? (
            <div className="flex flex-wrap gap-2">
              {labels.map((l) => {
                const id = String(l._id ?? l.id);
                const isSelected = selectedSet.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggle(id)}
                    disabled={disabled}
                    className={`rounded-md border px-2 py-1 text-xs hover:bg-gray-50 disabled:opacity-50 ${
                      isSelected ? "border-blue-300 bg-blue-50" : "border-gray-200 bg-white"
                    }`}
                    title={l.name}
                    aria-pressed={isSelected}
                  >
                    <LabelBadge label={l} />
                    <span className="sr-only">
                      Toggle {labelPrefix} {l.name}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-gray-600">No labels found.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

