import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { canAccessNote, isNoteAuthor } from "./security";
import { validateInput, noteIdSchema } from "./validation";
import { z } from "zod";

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

export async function validateNoteAccess(
  noteId: string,
  requireAuthor = false,
) {
  const user = await requireAuth();
  const validated = validateInput(noteIdSchema, noteId);
  if (!validated.success) throw new Error(validated.error);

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
  if (serialized.createdAt instanceof Date) {
    serialized.createdAt = serialized.createdAt.toISOString();
  }
  if (serialized.updatedAt instanceof Date) {
    serialized.updatedAt = serialized.updatedAt.toISOString();
  }
  return serialized as T;
}

export function serializeDatesArray<T extends Record<string, unknown>>(
  arr: T[],
): T[] {
  return arr.map(serializeDates);
}
