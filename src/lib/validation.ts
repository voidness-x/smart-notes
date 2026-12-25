import { z } from "zod";

export const noteIdSchema = z.string().uuid();
export const notebookIdSchema = z.string().uuid();
export const notebookNameSchema = z.string().trim().min(1).max(60);
export const notebookColorSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, "Invalid hex color");
export const noteTextSchema = z.string().max(5_000_000);
export const noteTitleSchema = z.string().max(500).trim();
export const noteTagsSchema = z
  .array(z.string().max(50).trim().toLowerCase())
  .max(20);
export const emailSchema = z.string().email().max(255);
export const passwordSchema = z.string().min(8).max(128);
export const ratingSchema = z.number().int().min(1).max(5);
export const commentSchema = z.string().max(5000).trim();
export const supportTitleSchema = z.string().trim().min(3).max(200);
export const supportDescriptionSchema = z.string().trim().min(10).max(5000);
export const questionSchema = z.string().trim().min(1).max(1000);
export const userNameSchema = z.string().max(100).trim();
export const inviteTokenSchema = z.string().length(64).regex(/^[0-9a-f]{64}$/i);
export const ticketPrioritySchema = z.enum(["low", "normal", "high", "urgent"]);
export const ticketCategorySchema = z.enum(["bug", "feature", "account", "general"]);

export function validateInput<T>(
  schema: z.ZodType<T>,
  input: unknown,
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return {
    success: false,
    error: result.error.issues[0]?.message || "Validation failed",
  };
}
