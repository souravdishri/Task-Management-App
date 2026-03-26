import { z } from "zod";

const hexColor = z.string().regex(/^#([0-9A-F]{3}){1,2}$/i, "Invalid color hex (e.g. #3b82f6)");

export const createLabelSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name too long"),
  color: hexColor.optional(),
  description: z.string().max(200, "Description too long").optional().or(z.literal("")),
});

export const updateLabelSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name too long").optional(),
  color: hexColor.optional(),
  description: z.string().max(200, "Description too long").optional().or(z.literal("")),
});

