import { getUser } from "@/auth/server";
import AskAIButton from "@/components/ui/AskAIButton";
import NewNoteButton from "@/components/ui/NewNoteButton";
import NoteTextInput from "@/components/ui/NoteTextInput";
import CollabButton from "@/components/ui/CollabButton";
import ImportPdfButton from "@/components/ui/ImportPdfButton";
import ExportPdfButton from "@/components/ui/ExportPdfButton";
import ExportMarkdownButton from "@/components/ui/ExportMarkdownButton";
import { prisma } from "@/db/prisma";
import { acceptInviteByTokenAction } from "@/actions/collaboration";
import { redirect } from "next/navigation";
import { isValidUUID } from "@/lib/security";
import type { NotebookItem, NoteItem } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export default async function NotesPage({ searchParams }: Props) {
  const params = await searchParams;
  const noteIdParam = params.noteId;
  const inviteToken = params.invite;
  const notebookParam = Array.isArray(params.notebook)
    ? params.notebook[0]
    : params.notebook;
  const user = await getUser();

  if (inviteToken && user) {
    const token = Array.isArray(inviteToken) ? inviteToken[0] : inviteToken;
    const result = await acceptInviteByTokenAction(token);
    if (!result.errorMessage && result.noteId) {
      redirect(`/notes?noteId=${result.noteId}`);
    }
  }

  const noteId = Array.isArray(noteIdParam) ? noteIdParam[0] : noteIdParam || "";

  if (!noteId && user) {
    try {
      const newestNote = await prisma.note.findFirst({
        where: {
          archived: false,
          OR: [
            { authorId: user.id },
            { collaborators: { some: { id: user.id } } },
          ],
        },
        orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
        select: { id: true },
      });

      if (newestNote) {
        redirect(`/notes?noteId=${newestNote.id}`);
      }

      const newId = uuidv4();
      await prisma.note.create({
        data: { id: newId, authorId: user.id, text: "", title: "No title" },
      });
      redirect(`/notes?noteId=${newId}`);
    } catch (error) {
      if (isRedirectError(error)) throw error;
    }
  }

  let note: NoteItem | null = null;
  let notebooks: NotebookItem[] = [];

  if (user) {
    try {
      const [fetchedNote, fetchedNotebooks] = await Promise.all([
        noteId && isValidUUID(noteId)
          ? prisma.note.findFirst({
              where: {
                id: noteId,
                OR: [
                  { authorId: user.id },
                  { collaborators: { some: { id: user.id } } },
                ],
              },
            })
          : Promise.resolve(null),
        prisma.notebook.findMany({
          where: { authorId: user.id },
          orderBy: { name: "asc" },
          select: { id: true, name: true, color: true },
        }),
      ]);
      note = fetchedNote;
      notebooks = fetchedNotebooks;
    } catch {
      note = null;
      notebooks = [];
    }
  }

  const isCollaborative = note?.isCollaborative ?? false;
  const isAuthor = note ? note.authorId === user?.id : false;

  return (
    <div className="flex h-full w-full flex-col items-center gap-4">
      <div className="flex w-full max-w-4xl flex-wrap justify-end gap-2">
        {noteId && isAuthor && (
          <CollabButton noteId={noteId} isCollaborative={isCollaborative} />
        )}
        <AskAIButton user={user} />
        <ExportMarkdownButton noteId={noteId} />
        <ExportPdfButton noteId={noteId} user={user} />
        <ImportPdfButton user={user} />
        <NewNoteButton user={user} defaultNotebookId={notebookParam} />
      </div>
      <NoteTextInput
        key={noteId || "empty"}
        noteId={noteId}
        startingNoteText={note?.text || ""}
        startingTags={note?.tags || []}
        startingTitle={note?.title || "No title"}
        startingPinned={note?.pinned ?? false}
        startingArchived={note?.archived ?? false}
        startingNotebookId={note?.notebookId ?? null}
        notebooks={notebooks}
        isAuthor={isAuthor}
        isCollaborative={isCollaborative}
      />
    </div>
  );
}
