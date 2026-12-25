"use server";

import { prisma } from "@/db/prisma";
import { requireAuth, safeError, validate } from "@/lib/helpers";
import {
  notebookColorSchema,
  notebookIdSchema,
  notebookNameSchema,
} from "@/lib/validation";

export const getNotebooksAction = async () => {
  try {
    const user = await requireAuth();
    const notebooks = await prisma.notebook.findMany({
      where: { authorId: user.id },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        color: true,
        _count: { select: { notes: true } },
      },
    });
    return { errorMessage: null, notebooks };
  } catch (error) {
    return { ...safeError(error, "Failed to load notebooks."), notebooks: [] };
  }
};

export const createNotebookAction = async (name: string, color = "#6366f1") => {
  try {
    const user = await requireAuth();
    const validName = validate(notebookNameSchema, name);
    const validColor = validate(notebookColorSchema, color);

    const existing = await prisma.notebook.findFirst({
      where: { authorId: user.id, name: validName },
      select: { id: true },
    });
    if (existing) {
      throw new Error("A notebook with this name already exists");
    }

    const notebook = await prisma.notebook.create({
      data: { name: validName, color: validColor, authorId: user.id },
      select: {
        id: true,
        name: true,
        color: true,
        _count: { select: { notes: true } },
      },
    });
    return { errorMessage: null, notebook };
  } catch (error) {
    return { ...safeError(error, "Failed to create notebook."), notebook: null };
  }
};

export const updateNotebookAction = async (
  notebookId: string,
  updates: { name?: string; color?: string },
) => {
  try {
    const user = await requireAuth();
    const validId = validate(notebookIdSchema, notebookId);

    const existing = await prisma.notebook.findFirst({
      where: { id: validId, authorId: user.id },
      select: { id: true },
    });
    if (!existing) throw new Error("Notebook not found");

    const data: { name?: string; color?: string } = {};
    if (updates.name !== undefined) {
      data.name = validate(notebookNameSchema, updates.name);
    }
    if (updates.color !== undefined) {
      data.color = validate(notebookColorSchema, updates.color);
    }

    const notebook = await prisma.notebook.update({
      where: { id: validId },
      data,
      select: {
        id: true,
        name: true,
        color: true,
        _count: { select: { notes: true } },
      },
    });
    return { errorMessage: null, notebook };
  } catch (error) {
    return { ...safeError(error, "Failed to update notebook."), notebook: null };
  }
};

export const deleteNotebookAction = async (notebookId: string) => {
  try {
    const user = await requireAuth();
    const validId = validate(notebookIdSchema, notebookId);

    const existing = await prisma.notebook.findFirst({
      where: { id: validId, authorId: user.id },
      select: { id: true },
    });
    if (!existing) throw new Error("Notebook not found");

    await prisma.notebook.delete({ where: { id: validId } });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to delete notebook.");
  }
};
