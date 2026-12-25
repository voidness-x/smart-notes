import { redirect } from "next/navigation";
import { getUser } from "@/auth/server";
import { acceptInviteByTokenAction } from "@/actions/collaboration";
import NotesWorkspaceClient from "@/components/ui/NotesWorkspaceClient";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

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

  const noteId = Array.isArray(noteIdParam)
    ? noteIdParam[0]
    : noteIdParam || "";

  return (
    <NotesWorkspaceClient
      user={user ? { id: user.id, email: user.email } : null}
      initialNoteId={noteId}
      defaultNotebookId={notebookParam}
    />
  );
}
