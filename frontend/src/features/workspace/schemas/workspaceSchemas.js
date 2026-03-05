import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z.string().min(1, "Workspace name is required").max(100, "Name too long"),
  description: z.string().max(1000, "Description too long").optional().or(z.literal("")),
  visibility: z.enum(["private", "shared", "workspace"]).optional(),
});

