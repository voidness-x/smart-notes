"use client";

import { useEffect, useRef } from "react";
import AskAIButton from "@/components/ui/AskAIButton";
import CollabButton from "@/components/ui/CollabButton";
import ExportMarkdownButton from "@/components/ui/ExportMarkdownButton";
import ExportPdfButton from "@/components/ui/ExportPdfButton";
import ImportPdfButton from "@/components/ui/ImportPdfButton";
import NewNoteButton from "@/components/ui/NewNoteButton";
import NoteTextInput from "@/components/ui/NoteTextInput";
import useNote from "@/hooks/useNote";

type Props = {
  user: { id: string; email?: string } | null;
  initialNoteId?: string;
  defaultNotebookId?: string;
};

export default function NotesWorkspaceClient({
  user,
  initialNoteId,
  defaultNotebookId,
}: Props) {
  const { activeNote, activeNoteId, notes, selectNote, replaceUrlNoteId } =
    useNote();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    if (initialNoteId && notes.some((n) => n.id === initialNoteId)) {
      if (activeNoteId !== initialNoteId) {
        selectNote(initialNoteId);
      }
      return;
    }

    if (activeNoteId) {
      replaceUrlNoteId(activeNoteId);
    }
  }, [activeNoteId, initialNoteId, notes, replaceUrlNoteId, selectNote]);

  const isCollaborative = activeNote?.isCollaborative ?? false;
  const isAuthor = Boolean(activeNote && user && activeNote.authorId === user.id);

  return (
    <div className="flex h-full w-full flex-col items-center gap-4">
      <div className="flex w-full max-w-4xl flex-wrap justify-end gap-2">
        {activeNoteId && isAuthor && (
          <CollabButton
            noteId={activeNoteId}
            isCollaborative={isCollaborative}
          />
        )}
        <AskAIButton user={user} />
        <ExportMarkdownButton noteId={activeNoteId} />
        <ExportPdfButton noteId={activeNoteId} user={user} />
        <ImportPdfButton user={user} />
        <NewNoteButton user={user} defaultNotebookId={defaultNotebookId} />
      </div>
      <NoteTextInput />
    </div>
  );
}
