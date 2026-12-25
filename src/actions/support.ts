"use server";

import { prisma } from "@/db/prisma";
import { requireAuth, requireRole, safeError, validate } from "@/lib/helpers";
import { isValidImageUrl, isValidUUID } from "@/lib/security";
import {
  commentSchema,
  emailSchema,
  supportDescriptionSchema,
  supportTitleSchema,
  ticketCategorySchema,
  ticketPrioritySchema,
} from "@/lib/validation";

const userSelect = { id: true, name: true, email: true };

export async function createSupportTicketAction(
  email: string,
  title: string,
  description: string,
  photoUrl?: string,
  priority = "normal",
  category = "general",
) {
  try {
    const user = await requireAuth();
    const validEmail = validate(emailSchema, email);
    const validTitle = validate(supportTitleSchema, title);
    const validDescription = validate(supportDescriptionSchema, description);
    const validPriority = validate(ticketPrioritySchema, priority);
    const validCategory = validate(ticketCategorySchema, category);

    if (photoUrl && !isValidImageUrl(photoUrl, 5_000_000)) {
      return {
        errorMessage: "Only PNG, JPEG, WebP, or GIF images are allowed.",
        success: false,
      };
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: user.id,
        email: validEmail,
        title: validTitle,
        description: validDescription,
        photoUrl: photoUrl || null,
        priority: validPriority,
        category: validCategory,
        status: "sent",
      },
    });
    return { errorMessage: null, success: true, ticket };
  } catch (error) {
    return { ...safeError(error, "Failed to create ticket."), success: false };
  }
}

export async function getMySupportTicketsAction() {
  try {
    const user = await requireAuth();
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { handledBy: { select: userSelect } },
    });
    return { errorMessage: null, tickets };
  } catch (error) {
    return { ...safeError(error, "Failed to load tickets."), tickets: [] };
  }
}

export async function getAllSupportTicketsAction() {
  try {
    await requireRole(["admin", "supervisor"]);
    const tickets = await prisma.supportTicket.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: userSelect },
        handledBy: { select: userSelect },
      },
    });
    return { errorMessage: null, tickets };
  } catch (error) {
    return { ...safeError(error, "Failed to load tickets."), tickets: [] };
  }
}

export async function assignTicketAction(ticketId: string) {
  try {
    const user = await requireRole(["admin", "supervisor"]);
    if (!isValidUUID(ticketId)) throw new Error("Invalid ticket");
    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        handledById: user.id,
        handledAt: new Date(),
        status: "being_processed",
      },
    });
    return { errorMessage: null, success: true, ticket };
  } catch (error) {
    return { ...safeError(error, "Failed to assign ticket."), success: false };
  }
}

export async function unassignTicketAction(ticketId: string) {
  try {
    await requireRole(["admin", "supervisor"]);
    if (!isValidUUID(ticketId)) throw new Error("Invalid ticket");
    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        handledById: null,
        handledAt: null,
        status: "sent",
      },
    });
    return { errorMessage: null, success: true };
  } catch (error) {
    return { ...safeError(error, "Failed to unassign ticket."), success: false };
  }
}

export async function reopenTicketAction(ticketId: string) {
  try {
    await requireRole(["admin", "supervisor"]);
    if (!isValidUUID(ticketId)) throw new Error("Invalid ticket");
    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: "being_processed",
        satisfied: null,
      },
    });
    return { errorMessage: null, success: true };
  } catch (error) {
    return { ...safeError(error, "Failed to reopen ticket."), success: false };
  }
}

export async function updateTicketPriorityAction(
  ticketId: string,
  priority: "low" | "normal" | "high" | "urgent",
) {
  try {
    await requireRole(["admin", "supervisor"]);
    if (!isValidUUID(ticketId)) throw new Error("Invalid ticket");
    const validPriority = validate(ticketPrioritySchema, priority);
    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { priority: validPriority },
    });
    return { errorMessage: null, success: true };
  } catch (error) {
    return { ...safeError(error, "Failed to update priority."), success: false };
  }
}

export async function updateTicketStatusAction(
  ticketId: string,
  status: "sent" | "being_processed" | "complete",
  solution?: string,
) {
  try {
    const user = await requireRole(["admin", "supervisor"]);
    if (!isValidUUID(ticketId)) throw new Error("Invalid ticket");
    const validSolution =
      solution !== undefined ? validate(commentSchema, solution) : undefined;

    const existing = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
      select: { handledById: true },
    });
    if (!existing) throw new Error("Invalid ticket");

    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status,
        ...(validSolution !== undefined && { solution: validSolution }),
        ...(status === "complete" &&
          !existing.handledById && { handledById: user.id, handledAt: new Date() }),
      },
      include: { handledBy: { select: userSelect } },
    });
    return { errorMessage: null, success: true, ticket };
  } catch (error) {
    return { ...safeError(error, "Failed to update ticket."), success: false };
  }
}

export async function submitTicketSatisfactionAction(
  ticketId: string,
  satisfied: boolean,
) {
  try {
    const user = await requireAuth();
    if (!isValidUUID(ticketId)) throw new Error("Invalid ticket");

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: ticketId },
      select: { userId: true, status: true },
    });
    if (!ticket || ticket.userId !== user.id || ticket.status !== "complete") {
      throw new Error("Invalid ticket");
    }

    await prisma.supportTicket.update({
      where: { id: ticketId },
      data: { satisfied },
    });
    return { errorMessage: null, success: true };
  } catch (error) {
    return { ...safeError(error, "Failed to save feedback."), success: false };
  }
}

export async function getTicketStatsAction() {
  try {
    await requireRole(["admin", "supervisor"]);
    const grouped = await prisma.supportTicket.groupBy({
      by: ["handledById"],
      where: { status: "complete", handledById: { not: null } },
      _count: { id: true },
    });

    const handlerIds = grouped
      .map((s) => s.handledById)
      .filter((id): id is string => Boolean(id));

    const handlers = await prisma.user.findMany({
      where: { id: { in: handlerIds } },
      select: userSelect,
    });
    const handlerMap = new Map(handlers.map((h) => [h.id, h]));

    return {
      errorMessage: null,
      stats: grouped
        .filter((s) => s.handledById)
        .map((s) => ({
          handler: handlerMap.get(s.handledById!) ?? null,
          count: s._count.id,
        })),
    };
  } catch (error) {
    return { ...safeError(error, "Failed to load ticket stats."), stats: [] };
  }
}
