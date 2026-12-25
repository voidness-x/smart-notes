"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteNoteAction } from "@/actions/notes";
import useNote from "@/hooks/useNote";
import type { NoteItem } from "@/lib/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  noteId: string;
  allNotes?: NoteItem[];
};

export default function DeleteNoteButton({ noteId, allNotes }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { activeNoteId, notes, removeNoteLocal, upsertNoteLocal, selectNote } =
    useNote();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    const sourceList = allNotes ?? notes;
    const backup = sourceList.find((n) => n.id === noteId);
    const remaining = sourceList
      .filter((n) => n.id !== noteId && !n.archived)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );

    startTransition(async () => {
      removeNoteLocal(noteId);
      if (noteId === activeNoteId) {
        const nextId = remaining[0]?.id ?? "";
        if (pathname === "/notes") {
          selectNote(nextId);
        } else {
          router.push(nextId ? `/notes?noteId=${nextId}` : "/notes");
        }
      }

      const { errorMessage } = await deleteNoteAction(noteId);
      if (errorMessage) {
        if (backup) upsertNoteLocal(backup);
        toast.error("Delete failed", { description: errorMessage });
        return;
      }

      toast.success("Note deleted");
    });
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive size-6 shrink-0"
          aria-label="Delete note"
        >
          <Trash2 className="size-3.5" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this note?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone and permanently deletes the note.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 w-24"
          >
            {isPending ? <Loader2 className="size-4 animate-spin" /> : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
