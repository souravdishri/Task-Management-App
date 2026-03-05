/**
 * Zod schemas for auth forms. Used with React Hook Form via @hookform/resolvers/zod.
 * Keeps validation rules in one place and mirrors backend expectations.
 */
import { z } from "zod";

/** Login: identifier (email or username) + password */
export const loginSchema = z.object({
  identifier: z
    .string()
    .min(1, "Email or username is required")
    .max(320, "Too long"),
  password: z
    .string()
    .min(1, "Password is required"),
});

/** Register: fullName, email, username, password. Backend expects these field names. */
export const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(1, "Full name is required")
      .max(100, "Name too long"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Invalid email address")
      .max(320, "Email too long"),
    username: z
      .string()
      .min(1, "Username is required")
      .min(3, "Username must be at least 3 characters")
      .max(50, "Username too long")
      .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscore"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(128, "Password too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
