import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { canAccessNote, isNoteAuthor } from "./security";
import { validateInput, noteIdSchema } from "./validation";
import { z } from "zod";

const SAFE_ERROR_MESSAGES = new Set([
  "You must be logged in",
  "Your account has been blocked",
  "Unauthorized",
  "You don't have permission",
  "Note not found",
  "Notebook not found",
  "A notebook with this name already exists",
  "Invalid user ID",
  "Invalid receiver ID",
  "Invalid invite",
  "Invalid invite ID",
  "Invalid or expired invite",
  "This invite is for a different user",
  "User not found",
  "User is already a collaborator",
  "An invite has already been sent to this user",
  "You cannot invite yourself",
  "You can only toggle collaboration on your own notes",
  "You can only create invites for your own notes",
  "You can only send invites for your own notes",
  "Review not found",
  "Invalid ticket",
  "No PDF file provided",
  "Only PDF files are supported",
  "PDF file is too large (max 3 MB)",
  "Could not extract text from PDF",
  "Note is empty",
  "Too many questions",
  "Invalid password",
]);

export function safeError(error: unknown, fallback = "Something went wrong. Please try again."): {
  errorMessage: string;
} {
  if (error instanceof Error && SAFE_ERROR_MESSAGES.has(error.message)) {
    return { errorMessage: error.message };
  }
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  ) {
    return { errorMessage: "A record with this value already exists" };
  }
  return { errorMessage: fallback };
}

export async function ensureUserRecord(userId: string, email: string) {
  return prisma.user.upsert({
    where: { id: userId },
    update: {},
    create: { id: userId, email },
    select: {
      id: true,
      email: true,
      name: true,
      avatarUrl: true,
      role: true,
      blocked: true,
    },
  });
}

export async function requireAuth() {
  const user = await getUser();
  if (!user) throw new Error("You must be logged in");

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, role: true, blocked: true },
  });

  if (dbUser?.blocked) {
    throw new Error("Your account has been blocked");
  }

  return user;
}

export async function validateNoteAccess(noteId: string, requireAuthor = false) {
  const user = await requireAuth();
  const validated = validateInput(noteIdSchema, noteId);
  if (!validated.success) throw new Error("Note not found");

  const hasAccess = requireAuthor
    ? await isNoteAuthor(validated.data, user.id)
    : await canAccessNote(validated.data, user.id);

  if (!hasAccess) throw new Error("You don't have permission");
  return { user, noteId: validated.data };
}

export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = validateInput(schema, input);
  if (!result.success) throw new Error(result.error);
  return result.data;
}

export async function requireRole(allowedRoles: string[]) {
  const user = await requireAuth();
  const userData = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, blocked: true },
  });
  if (!userData || userData.blocked || !allowedRoles.includes(userData.role)) {
    throw new Error("Unauthorized");
  }
  return user;
}

export function serializeDates<T extends Record<string, unknown>>(obj: T): T {
  const serialized = { ...obj } as Record<string, unknown>;
  for (const key of ["createdAt", "updatedAt", "handledAt", "lastActiveAt"]) {
    if (serialized[key] instanceof Date) {
      serialized[key] = (serialized[key] as Date).toISOString();
    }
  }
  return serialized as T;
}

export function serializeDatesArray<T extends Record<string, unknown>>(arr: T[]): T[] {
  return arr.map(serializeDates);
}
