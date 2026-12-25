"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { createNoteAction } from "@/actions/notes";
import { Button } from "./button";

type Props = {
  user: User | null;
  defaultNotebookId?: string | null;
};

export default function NewNoteButton({ user, defaultNotebookId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!user) {
      router.push("/login");
      return;
    }

    setLoading(true);
    const uuid = uuidv4();
    const result = await createNoteAction(uuid, defaultNotebookId);
    setLoading(false);

    if (result.errorMessage) {
      toast.error(result.errorMessage);
      return;
    }

    toast.success("New note created");
    router.push(`/notes?noteId=${uuid}`);
    router.refresh();
  };

  return (
    <Button onClick={handleClick} disabled={loading} className="gap-1.5">
      {loading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
      New Note
    </Button>
  );
}
