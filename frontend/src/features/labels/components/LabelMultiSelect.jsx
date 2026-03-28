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
  // `selectedLabelIds`: This is an array of IDs passed down from the parent (e.g., ['id1', 'id2']).
  selectedLabelIds,
  onChange,
  labelPrefix = "labels",
  disabled = false,
}) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

/*
`The Search Flow (Debouncing)`:
This prevents the API from being "spammed" every time you hit a key.
1. You type "B" in the input. `searchInput` updates instantly.
2. The `useEffect` starts a `300ms timer`.
3. If you type "u" and "g" quickly, the timer `resets` each time.
4. Once you stop typing for 300ms, `setDebouncedSearch("Bug")` runs.
5. `useLabelsQuery` sees the search string changed and finally makes `one` API call to find labels matching "Bug".
*/
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const labelsQuery = useLabelsQuery({ workspaceId, search: debouncedSearch.trim() || "" });
  const labels = labelsQuery.data?.labels ?? [];

  // `selectedSet` (The Optimizer): Inside the component, we turn that `array` into a `Set` using `useMemo`.
  // `Why?` 
  // Checking if an item exists in an `Array` is `slow` (`.includes`). 
  // Checking if it exists in a `Set` is `instant` (`.has`).
  const selectedSet = useMemo(() => {
    const s = new Set();
    (selectedLabelIds ?? []).forEach((id) => s.add(String(id)));
    return s;
  }, [selectedLabelIds]);

  // here in the `toggle` function (logic):
  // You noticed it doesn't `return` anything. 
  // That’s because its only job is to `trigger` the `onChange` callback.
  const toggle = (labelId) => {
    const id = String(labelId);
    const current = Array.isArray(selectedLabelIds) ? selectedLabelIds : [];

    if (selectedSet.has(id)) {
    // IF `ALREADY SELECTED`: `Remove` it
    // We send a `NEW array` to the parent `WITHOUT` this `ID`
      onChange(current.filter((x) => String(x) !== id));
    } else {
    // IF NOT SELECTED: Add it
    // We send a NEW array to the parent WITH this ID added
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
                // `isSelected`: While looping through all available labels from the `API`, we ask the `Set`: "Do you have this `ID`?" If `yes`, we paint the button `blue`.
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
                    // aria-pressed is an `accessibility` attribute. It tells `screen readers` (tools used by visually impaired users) that a `button` is behaving like a `toggle switch` (on/off) rather than a normal click button.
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




/*
Notes:

`Debouncing:`
In JavaScript, debouncing is a `performance optimization technique` that `limits` the rate at which a function is `executed`. 
It `ensures` a function only `runs` after a `specified period of inactivity` has passed since the `last time it was triggered`. 

How Debouncing Works:
When a `debounced function` is `called`, it `starts a timer`. 
If the function is `called again before the timer expires`, the `previous timer` is `canceled` and a `new one starts`. 
The `actual logic` only `executes` when the `timer finally completes` without being `reset`

`Set:`
Set object is `a built-in collection of unique values of any type`, meaning each value can only occur once. 
Sets are particularly useful for deduplication and performing fast existence checks

Key Characteristics:
Uniqueness: Duplicate values are automatically ignored.
Ordered: Elements are stored in the order they were inserted, which is preserved during iteration.
Iterable: You can loop through a Set using for...of or forEach().
No Indexing: Unlike arrays, you cannot access a Set's elements by index (e.g., mySet[0] is undefined). 

Common Methods and Properties:
new Set([iterable]): Creates a new Set object. You can optionally pass an iterable like an array to initialize it.
add(value): Adds a new element to the Set. It returns the Set itself, allowing for method chaining.
delete(value): Removes a specific element and returns true if it existed, false otherwise.
has(value): Returns a boolean indicating if the value exists in the Set.
clear(): Removes all elements from the Set.
size: A property that returns the number of elements in the Set. 

Practical Usage:
1. Removing Duplicates from an Array 
A common trick to remove duplicates is to convert an array into a Set and back into an array using the Spread Syntax: 

const numbers = [1, 2, 2, 3, 4, 4];
const uniqueNumbers = [...new Set(numbers)]; // [1, 2, 3, 4]

2. Working with Objects
Sets use a strict equality check (===), but with a special rule that NaN is equal to NaN. For objects, uniqueness is determined by reference, not by content. Two different objects with identical properties are both stored: 

const mySet = new Set();
mySet.add({ a: 1 });
mySet.add({ a: 1 }); // Both are added because they are different object references.

Advanced Set Operations:
Newer Set Methods (available in modern browsers since June 2024) allow for standard mathematical operations: 

union(other): Returns a Set containing elements from both.
intersection(other): Returns a Set with elements present in both.
difference(other): Returns a Set with elements present in the first but not the second. 

*/

