"use server";

import { randomBytes } from "crypto";
import { prisma } from "@/db/prisma";
import { getSiteUrl } from "@/lib/env";
import { requireAuth, safeError, validate, validateNoteAccess } from "@/lib/helpers";
import { isValidUUID } from "@/lib/security";
import { inviteTokenSchema } from "@/lib/validation";

function createExpirationDate(days = 7) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);
  return expiresAt;
}

export const toggleCollaborationAction = async (
  noteId: string,
  isCollaborative: boolean,
) => {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId, true);
    const note = await prisma.note.findUnique({
      where: { id: validId },
      include: { collaborators: { select: { id: true } } },
    });
    if (!note) throw new Error("You can only toggle collaboration on your own notes");

    await prisma.note.update({
      where: { id: validId },
      data: isCollaborative
        ? { isCollaborative: true }
        : {
            isCollaborative: false,
            ...(note.collaborators.length > 0 && {
              collaborators: {
                disconnect: note.collaborators.map((c) => ({ id: c.id })),
              },
            }),
          },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to update collaboration.");
  }
};

export const createInviteLinkAction = async (noteId: string) => {
  try {
    const { noteId: validId, user } = await validateNoteAccess(noteId, true);
    const inviteToken = randomBytes(32).toString("hex");

    await prisma.collaborationInvite.create({
      data: {
        noteId: validId,
        senderId: user.id,
        inviteToken,
        expiresAt: createExpirationDate(),
        status: "pending",
      },
    });

    return {
      errorMessage: null,
      inviteLink: `${getSiteUrl()}/notes?invite=${inviteToken}`,
    };
  } catch (error) {
    return safeError(error, "Failed to create invite link.");
  }
};

export const sendInviteByUserIdAction = async (
  noteId: string,
  receiverId: string,
) => {
  try {
    const { noteId: validId, user } = await validateNoteAccess(noteId, true);
    if (!isValidUUID(receiverId)) throw new Error("Invalid receiver ID");
    if (receiverId === user.id) throw new Error("You cannot invite yourself");

    const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
    if (!receiver) throw new Error("User not found");

    const alreadyCollaborator = await prisma.note.findFirst({
      where: { id: validId, collaborators: { some: { id: receiverId } } },
      select: { id: true },
    });
    if (alreadyCollaborator) throw new Error("User is already a collaborator");

    const existingInvite = await prisma.collaborationInvite.findFirst({
      where: { noteId: validId, receiverId, status: "pending" },
      select: { id: true },
    });
    if (existingInvite) {
      throw new Error("An invite has already been sent to this user");
    }

    await prisma.collaborationInvite.create({
      data: {
        noteId: validId,
        senderId: user.id,
        receiverId,
        inviteToken: randomBytes(32).toString("hex"),
        expiresAt: createExpirationDate(),
        status: "pending",
      },
    });

    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to send invite.");
  }
};

export const getPendingInvitesAction = async () => {
  try {
    const user = await requireAuth();
    const invites = await prisma.collaborationInvite.findMany({
      where: {
        receiverId: user.id,
        status: "pending",
        expiresAt: { gte: new Date() },
      },
      include: {
        note: { select: { id: true, title: true, text: true } },
        sender: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { errorMessage: null, invites };
  } catch (error) {
    return { ...safeError(error, "Failed to load invites."), invites: [] };
  }
};

export const acceptInviteAction = async (inviteId: string) => {
  try {
    const user = await requireAuth();
    if (!isValidUUID(inviteId)) throw new Error("Invalid invite ID");

    const invite = await prisma.collaborationInvite.findUnique({
      where: { id: inviteId },
      select: { id: true, noteId: true, receiverId: true, status: true, expiresAt: true },
    });
    if (
      !invite ||
      invite.receiverId !== user.id ||
      invite.status !== "pending" ||
      invite.expiresAt < new Date()
    ) {
      throw new Error("Invalid or expired invite");
    }

    await prisma.$transaction([
      prisma.note.update({
        where: { id: invite.noteId },
        data: { isCollaborative: true, collaborators: { connect: { id: user.id } } },
      }),
      prisma.collaborationInvite.update({
        where: { id: inviteId },
        data: { status: "accepted" },
      }),
    ]);

    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to accept invite.");
  }
};

export const rejectInviteAction = async (inviteId: string) => {
  try {
    const user = await requireAuth();
    if (!isValidUUID(inviteId)) throw new Error("Invalid invite ID");

    const invite = await prisma.collaborationInvite.findUnique({
      where: { id: inviteId },
      select: { receiverId: true, status: true },
    });
    if (!invite || invite.receiverId !== user.id || invite.status !== "pending") {
      throw new Error("Invalid invite");
    }

    await prisma.collaborationInvite.update({
      where: { id: inviteId },
      data: { status: "rejected" },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to reject invite.");
  }
};

export async function getNoteCollaboratorsAction(noteId: string) {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId, true);
    const note = await prisma.note.findUnique({
      where: { id: validId },
      select: {
        collaborators: {
          select: { id: true, email: true, name: true, avatarUrl: true },
        },
      },
    });
    return { errorMessage: null, collaborators: note?.collaborators ?? [] };
  } catch (error) {
    return { ...safeError(error, "Failed to load collaborators."), collaborators: [] };
  }
}

export async function removeCollaboratorAction(noteId: string, collaboratorId: string) {
  try {
    const { noteId: validId } = await validateNoteAccess(noteId, true);
    if (!isValidUUID(collaboratorId)) throw new Error("Invalid user ID");

    await prisma.note.update({
      where: { id: validId },
      data: { collaborators: { disconnect: { id: collaboratorId } } },
    });
    return { errorMessage: null };
  } catch (error) {
    return safeError(error, "Failed to remove collaborator.");
  }
}

export async function acceptInviteByTokenAction(inviteToken: string) {
  try {
    const user = await requireAuth();
    const validToken = validate(inviteTokenSchema, inviteToken);

    const invite = await prisma.collaborationInvite.findUnique({
      where: { inviteToken: validToken },
      include: { note: { select: { authorId: true } } },
    });
    if (
      !invite ||
      invite.status !== "pending" ||
      invite.expiresAt < new Date() ||
      invite.note.authorId === user.id
    ) {
      throw new Error("Invalid or expired invite");
    }
    if (invite.receiverId && invite.receiverId !== user.id) {
      throw new Error("This invite is for a different user");
    }

    await prisma.$transaction([
      prisma.note.update({
        where: { id: invite.noteId },
        data: { isCollaborative: true, collaborators: { connect: { id: user.id } } },
      }),
      prisma.collaborationInvite.update({
        where: { id: invite.id },
        data: { status: "accepted", receiverId: invite.receiverId ?? user.id },
      }),
    ]);

    return { errorMessage: null, noteId: invite.noteId };
  } catch (error) {
    return { ...safeError(error, "Failed to accept invite."), noteId: undefined };
  }
};
