"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createNoteAction } from "@/actions/notes";
import useNote from "@/hooks/useNote";
import { Button } from "./button";

type Props = {
  user: { id: string; email?: string } | null;
  defaultNotebookId?: string | null;
};

export default function NewNoteButton({ user, defaultNotebookId }: Props) {
  const router = useRouter();
  const { upsertNoteLocal, removeNoteLocal, selectNote } = useNote();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!user) {
      router.push("/login");
      return;
    }

    const uuid = uuidv4();
    const now = new Date().toISOString();
    upsertNoteLocal({
      id: uuid,
      title: "No title",
      text: "",
      tags: [],
      pinned: false,
      archived: false,
      isCollaborative: false,
      authorId: user.id,
      notebookId: defaultNotebookId ?? null,
      createdAt: now,
      updatedAt: now,
    });
    selectNote(uuid);

    setLoading(true);
    const result = await createNoteAction(uuid, defaultNotebookId);
    setLoading(false);

    if (result.errorMessage) {
      removeNoteLocal(uuid);
      toast.error(result.errorMessage);
      return;
    }

    toast.success("New note created");
  };

  return (
    <Button onClick={handleClick} disabled={loading} className="gap-1.5">
      {loading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
      New Note
    </Button>
  );
}
