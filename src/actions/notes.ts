"use server";

import { prisma } from "@/db/prisma";
import openai from "@/openai";
import {
  requireAuth,
  safeError,
  serializeDates,
  validate,
  validateNoteAccess,
} from "@/lib/helpers";
import { sanitizeNoteHTML } from "@/lib/security";
import { toSafeFileName } from "@/lib/markdown";
import { htmlToPlainText } from "@/lib/utils";
import {
  notebookIdSchema,
  noteIdSchema,
  noteTagsSchema,
  noteTextSchema,
  noteTitleSchema,
  questionSchema,
} from "@/lib/validation";
import pdfParse from "pdf-parse";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { v4 as uuidv4 } from "uuid";

const MAX_PDF_BYTES = 3 * 1024 * 1024;
const MAX_AI_CONTEXT_CHARS = 32_000;

export const createNoteAction = async (noteId: string, notebookId?: string | null) => {
  try {
    const user = await requireAuth();
    const validId = validate(noteIdSchema, noteId);
    let validNotebookId: string | null = null;

    if (notebookId) {
      const checked = validate(notebookIdSchema, notebookId);
      const owned = await prisma.notebook.findFirst({
        where: { id: checked, authorId: user.id },
        select: { id: true },
      });
      if (owned) validNotebookId = owned.id;
    }

    await prisma.note.create({
      data: {
        id: validId,
        authorId: user.id,
        text: "",
        title: "No title",
        notebookId: validNotebookId,
      },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to create note.");
  }
};

export const updateNoteAction = async (noteId: string, text: string) => {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId);
    const validText = sanitizeNoteHTML(validate(noteTextSchema, text));
    await prisma.note.update({
      where: { id: validId },
      data: { text: validText },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to save note.");
  }
};

export const deleteNoteAction = async (noteId: string) => {
  try {
    const { noteId: validId, user } = await validateNoteAccess(noteId, true);
    await prisma.note.delete({ where: { id: validId, authorId: user.id } });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to delete note.");
  }
};

export async function duplicateNoteAction(noteId: string) {
  try {
    const { noteId: validId, user } = await validateNoteAccess(noteId);
    const source = await prisma.note.findUnique({
      where: { id: validId },
      select: { title: true, text: true, tags: true, notebookId: true, authorId: true },
    });
    if (!source) throw new Error("Note not found");

    const newId = uuidv4();
    const baseTitle = (source.title || "Untitled").trim();
    const created = await prisma.note.create({
      data: {
        id: newId,
        authorId: user.id,
        title: `${baseTitle} (Copy)`.slice(0, 500),
        text: source.text,
        tags: source.tags,
        notebookId: source.authorId === user.id ? source.notebookId : null,
      },
    });
    return {
      errorMessage: null,
      noteId: newId,
      note: serializeDates(created),
    };
  } catch (error) {
    return { ...safeError(error, "Failed to duplicate note."), noteId: null, note: null };
  }
}

export async function togglePinAction(noteId: string) {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId);
    const note = await prisma.note.findUnique({
      where: { id: validId },
      select: { pinned: true },
    });
    if (!note) throw new Error("Note not found");
    const updated = await prisma.note.update({
      where: { id: validId },
      data: { pinned: !note.pinned },
      select: { pinned: true },
    });
    return { errorMessage: null, success: true, pinned: updated.pinned };
  } catch (error) {
    return { ...safeError(error, "Failed to update pin."), success: false };
  }
};

export const toggleArchiveAction = async (noteId: string) => {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId, true);
    const note = await prisma.note.findUnique({
      where: { id: validId },
      select: { archived: true },
    });
    if (!note) throw new Error("Note not found");
    const updated = await prisma.note.update({
      where: { id: validId },
      data: { archived: !note.archived, pinned: false },
      select: { archived: true },
    });
    return { errorMessage: null, success: true, archived: updated.archived };
  } catch (error) {
    return { ...safeError(error, "Failed to update archive."), success: false };
  }
};

export const moveNoteToNotebookAction = async (
  noteId: string,
  notebookId: string | null,
) => {
  try {
    const { noteId: validId, user } = await validateNoteAccess(noteId, true);
    let targetNotebookId: string | null = null;

    if (notebookId) {
      const checked = validate(notebookIdSchema, notebookId);
      const owned = await prisma.notebook.findFirst({
        where: { id: checked, authorId: user.id },
        select: { id: true },
      });
      if (!owned) throw new Error("Notebook not found");
      targetNotebookId = owned.id;
    }

    await prisma.note.update({
      where: { id: validId },
      data: { notebookId: targetNotebookId },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to move note.");
  }
};

export const updateNoteTagsAction = async (noteId: string, tags: string[]) => {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId);
    const validTags = Array.from(new Set(validate(noteTagsSchema, tags).filter(Boolean)));
    await prisma.note.update({ where: { id: validId }, data: { tags: validTags } });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to update tags.");
  }
};

export const updateNoteTitleAction = async (noteId: string, title: string) => {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId);
    const validTitle = validate(noteTitleSchema, title) || "No title";
    await prisma.note.update({ where: { id: validId }, data: { title: validTitle } });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to update title.");
  }
};

export const importPdfNoteAction = async (formData: FormData) => {
  try {
    const user = await requireAuth();
    const file = formData.get("file");

    if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
      throw new Error("No PDF file provided");
    }

    const pdfFile = file as File;
    if (pdfFile.type && pdfFile.type !== "application/pdf") {
      throw new Error("Only PDF files are supported");
    }
    if (pdfFile.size > MAX_PDF_BYTES) {
      throw new Error("PDF file is too large (max 3 MB)");
    }

    const buffer = Buffer.from(await pdfFile.arrayBuffer());
    if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new Error("Only PDF files are supported");
    }

    const parsed = await pdfParse(buffer);
    const rawText = parsed.text?.trim();
    if (!rawText) throw new Error("Could not extract text from PDF");

    const paragraphs = rawText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const content = sanitizeNoteHTML(
      paragraphs.map((p) => `<p>${p.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`).join(""),
    );

    const derivedTitle =
      (pdfFile.name || "Imported PDF").replace(/\.pdf$/i, "").trim() || "Imported PDF";
    const noteId = uuidv4();

    const created = await prisma.note.create({
      data: { id: noteId, authorId: user.id, title: derivedTitle, text: content },
    });

    return { errorMessage: null, noteId, note: serializeDates(created) };
  } catch (error) {
    return safeError(error, "Failed to import PDF.");
  }
};

export const exportNoteAsPdfAction = async (
  noteId: string,
  title: string,
  htmlContent: string,
) => {
  try {
    await validateNoteAccess(noteId);
    const safeTitle = validate(noteTitleSchema, title ?? "") || "Smart Notes Export";
    const safeContent = validate(noteTextSchema, htmlContent ?? "");
    const plainText = htmlToPlainText(safeContent);
    if (!plainText) throw new Error("Note is empty");

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontSize = 12;
    const lineHeight = fontSize * 1.45;
    const margin = 50;

    const addPage = () => {
      const page = pdfDoc.addPage();
      const { width, height } = page.getSize();
      return { page, width, height };
    };

    let { page, width, height } = addPage();
    let y = height - margin;

    const drawLine = (line: string) => {
      if (y <= margin) {
        ({ page, width, height } = addPage());
        y = height - margin;
      }
      page.drawText(line, { x: margin, y, size: fontSize, font, lineHeight });
      y -= lineHeight;
    };

    page.drawText(safeTitle.replace(/[^\x20-\x7E]/g, ""), {
      x: margin,
      y,
      size: 18,
      font,
    });
    y -= lineHeight * 2;

    for (const paragraph of plainText.split(/\n+/)) {
      const cleanPara = paragraph.replace(/[^\x20-\x7E]/g, "").trim();
      if (!cleanPara) {
        y -= lineHeight;
        continue;
      }
      let current = "";
      for (const word of cleanPara.split(/\s+/)) {
        const candidate = current ? `${current} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, fontSize) <= width - margin * 2) {
          current = candidate;
        } else {
          if (current) drawLine(current);
          current = word;
        }
      }
      if (current) drawLine(current);
      y -= lineHeight * 0.6;
    }

    const pdfBytes = await pdfDoc.save();
    return {
      errorMessage: null,
      pdfBase64: Buffer.from(pdfBytes).toString("base64"),
      fileName: `${toSafeFileName(safeTitle)}.pdf`,
    };
  } catch (error) {
    return safeError(error, "Failed to export PDF.");
  }
};

export const checkNoteUpdateAction = async (
  noteId: string,
  lastUpdatedAt: string,
) => {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId);
    const note = await prisma.note.findUnique({
      where: { id: validId },
      select: { text: true, title: true, tags: true, updatedAt: true },
    });
    if (!note) return { errorMessage: "Note not found", hasUpdate: false };

    const hasUpdate = note.updatedAt.getTime() > new Date(lastUpdatedAt).getTime();
    if (!hasUpdate) return { errorMessage: null, hasUpdate: false };

    return {
      errorMessage: null,
      hasUpdate: true,
      text: note.text,
      title: note.title || "No title",
      tags: note.tags,
      updatedAt: note.updatedAt.toISOString(),
    };
  } catch (error) {
    return { ...safeError(error), hasUpdate: false };
  }
};

export const askAIAboutNotesAction = async (question: string) => {
  try {
    const user = await requireAuth();
    const validQuestion = validate(questionSchema, question);

    const notes = await prisma.note.findMany({
      where: { authorId: user.id, archived: false },
      orderBy: { updatedAt: "desc" },
      select: { title: true, text: true, updatedAt: true },
      take: 50,
    });

    if (notes.length === 0) return "You don't have any active notes yet.";

    let context = "";
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      const plainText = htmlToPlainText(note.text);
      const entry = `Note ${i + 1}: ${note.title || "Untitled"} (Updated: ${note.updatedAt.toISOString().slice(0, 10)})\n${plainText}\n\n`;
      if (context.length + entry.length > MAX_AI_CONTEXT_CHARS) break;
      context += entry;
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.5,
      max_tokens: 700,
      messages: [
        {
          role: "system",
          content:
            "You are Smart Notes AI. Answer strictly in clean plain text using the user's notes below. Do not output HTML. If the answer is not in the notes, clearly say so.",
        },
        {
          role: "user",
          content: `Notes:\n\n${context}\nQuestion: ${validQuestion}`,
        },
      ],
    });

    return completion.choices[0]?.message?.content?.trim() || "I couldn't generate a response.";
  } catch (error) {
    return safeError(error, "Failed to get AI response.").errorMessage;
  }
};
