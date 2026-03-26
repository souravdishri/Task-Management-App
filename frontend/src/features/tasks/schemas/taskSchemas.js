import { z } from "zod";

export const taskStatusEnum = z.enum(["todo", "in_progress", "blocked", "done"]);
export const taskPriorityEnum = z.enum(["low", "medium", "high", "urgent"]);

export const createTaskSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().max(5000, "Description too long").optional().or(z.literal("")),
  priority: taskPriorityEnum.optional(),
  status: taskStatusEnum.optional(),
  labels: z.array(z.string().min(1)).optional(),
  workspace: z.string().min(1, "Workspace is required"),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long").optional(),
  description: z.string().max(5000, "Description too long").optional().or(z.literal("")),
  priority: taskPriorityEnum.optional(),
  status: taskStatusEnum.optional(),
  labels: z.array(z.string().min(1)).optional(),
});

