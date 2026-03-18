import { useState } from "react";
import { useTaskCommentsQuery } from "../hooks/useTaskCommentsQuery.js";
import {
  useAddCommentMutation,
  useDeleteCommentMutation,
  usePinCommentMutation,
  useUnpinCommentMutation,
  useToggleReactionMutation,
} from "../hooks/useCommentMutations.js";

export function CommentsPanel({ taskId }) {
  const commentsQuery = useTaskCommentsQuery(taskId);
  const addMutation = useAddCommentMutation(taskId);
  const delMutation = useDeleteCommentMutation(taskId);
  const pinMutation = usePinCommentMutation(taskId);
  const unpinMutation = useUnpinCommentMutation(taskId);
  const reactMutation = useToggleReactionMutation(taskId);

  const [content, setContent] = useState("");
  const [reactionType, setReactionType] = useState("👍");

  const comments = commentsQuery.data?.comments ?? [];

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-800">Comments</h3>

      <div className="mt-3 space-y-2">
        <textarea
          rows={3}
          className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder="Write a comment…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button
          type="button"
          disabled={!content.trim() || addMutation.isPending}
          onClick={() =>
            addMutation.mutate(content.trim(), {
              onSuccess: () => setContent(""),
            })
          }
          className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {addMutation.isPending ? "Posting…" : "Post comment"}
        </button>
      </div>

      <div className="mt-5">
        {commentsQuery.isLoading ? <p className="text-sm text-gray-600">Loading…</p> : null}
        {commentsQuery.isError ? (
          <p className="text-sm text-red-600">{commentsQuery.error?.message || "Failed to load"}</p>
        ) : null}

        {!commentsQuery.isLoading && !commentsQuery.isError ? (
          comments.length ? (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li key={c._id} className="rounded-md border border-gray-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-gray-800">{c.content}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {c.author?.fullName || c.author} •{" "}
                        {c.createdAt ? new Date(c.createdAt).toLocaleString() : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className="text-xs text-gray-700 hover:underline"
                        onClick={() =>
                          (c.isPinned ? unpinMutation : pinMutation).mutate(c._id)
                        }
                      >
                        {c.isPinned ? "Unpin" : "Pin"}
                      </button>
                      <select
                        className="rounded-md border border-gray-300 px-2 py-1 text-xs"
                        value={reactionType}
                        onChange={(e) => setReactionType(e.target.value)}
                      >
                        <option value="👍">👍</option>
                        <option value="❤️">❤️</option>
                        <option value="🎉">🎉</option>
                      </select>
                      <button
                        type="button"
                        className="text-xs text-gray-700 hover:underline"
                        onClick={() =>
                          reactMutation.mutate({ commentId: c._id, type: reactionType })
                        }
                      >
                        React
                      </button>
                      <button
                        type="button"
                        className="text-xs text-red-600 hover:underline"
                        onClick={() => delMutation.mutate(c._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-600">No comments yet.</p>
          )
        ) : null}
      </div>
    </div>
  );
}

