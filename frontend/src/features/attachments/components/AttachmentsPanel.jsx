import { useState } from "react";
import { useTaskAttachmentsQuery } from "../hooks/useTaskAttachmentsQuery.js";
import {
  useUploadAttachmentMutation,
  useDeleteAttachmentMutation,
  useReplaceAttachmentMutation,
} from "../hooks/useAttachmentMutations.js";

export function AttachmentsPanel({ taskId }) {
  const attachmentsQuery = useTaskAttachmentsQuery(taskId);
  const uploadMutation = useUploadAttachmentMutation(taskId);
  const deleteMutation = useDeleteAttachmentMutation(taskId);
  const replaceMutation = useReplaceAttachmentMutation(taskId);

  const [replaceForId, setReplaceForId] = useState("");

  const attachments = attachmentsQuery.data?.attachments ?? [];

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-800">Attachments</h3>

      <div className="mt-3 flex items-center gap-2">
        <input
          type="file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) uploadMutation.mutate(file);
          }}
        />
        {uploadMutation.isPending ? <span className="text-xs text-gray-500">Uploading…</span> : null}
      </div>

      <div className="mt-5">
        {attachmentsQuery.isLoading ? <p className="text-sm text-gray-600">Loading…</p> : null}
        {attachmentsQuery.isError ? (
          <p className="text-sm text-red-600">
            {attachmentsQuery.error?.message || "Failed to load attachments"}
          </p>
        ) : null}

        {!attachmentsQuery.isLoading && !attachmentsQuery.isError ? (
          attachments.length ? (
            <ul className="space-y-3">
              {attachments.map((a) => (
                <li key={a._id} className="rounded-md border border-gray-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-medium text-gray-800">
                        {a.type === "file" ? a.file?.originalName : "Link"}
                      </p>
                      {a.type === "file" ? (
                        <a
                          className="text-xs text-blue-600 hover:underline"
                          href={a.file?.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open file
                        </a>
                      ) : (
                        <a
                          className="text-xs text-blue-600 hover:underline"
                          href={a.link}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Open link
                        </a>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        className="text-xs text-red-600 hover:underline"
                        onClick={() => deleteMutation.mutate(a._id)}
                      >
                        Delete
                      </button>

                      {a.type === "file" ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className="text-xs text-gray-700 hover:underline"
                            onClick={() => setReplaceForId(a._id)}
                          >
                            Replace
                          </button>
                          {replaceForId === a._id ? (
                            <input
                              type="file"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  replaceMutation.mutate({ attachmentId: a._id, file });
                                  setReplaceForId("");
                                }
                              }}
                            />
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-600">No attachments yet.</p>
          )
        ) : null}
      </div>
    </div>
  );
}

