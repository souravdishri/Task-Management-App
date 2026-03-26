export const labelKeys = {
  list: (workspaceId, search) => ["labels", "list", workspaceId ?? "", search ?? ""],
  detail: (labelId) => ["labels", "detail", labelId],
};

