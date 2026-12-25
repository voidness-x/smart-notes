"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteNoteAction } from "@/actions/notes";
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
  deleteNoteLocally?: (noteId: string) => void;
  allNotes?: NoteItem[];
};

export default function DeleteNoteButton({
  noteId,
  deleteNoteLocally,
  allNotes,
}: Props) {
  const router = useRouter();
  const activeNoteId = useSearchParams().get("noteId") || "";
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      deleteNoteLocally?.(noteId);
      const { errorMessage } = await deleteNoteAction(noteId);
      if (errorMessage) {
        toast.error("Delete failed", { description: errorMessage });
        router.refresh();
        return;
      }

      toast.success("Note deleted");
      if (noteId === activeNoteId && allNotes) {
        const remaining = allNotes
          .filter((n) => n.id !== noteId)
          .sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
          );
        router.push(remaining.length > 0 ? `/notes?noteId=${remaining[0].id}` : "/notes");
      }
      router.refresh();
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
