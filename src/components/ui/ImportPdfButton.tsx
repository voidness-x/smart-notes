"use client";

import { ChangeEvent, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { importPdfNoteAction } from "@/actions/notes";
import useNote from "@/hooks/useNote";
import { Button } from "./button";

type Props = {
  user: { id: string; email?: string } | null;
};

export default function ImportPdfButton({ user }: Props) {
  const router = useRouter();
  const { upsertNoteLocal, selectNote } = useNote();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  const handleTrigger = () => {
    if (!user) {
      router.push("/login");
      return;
    }
    inputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Please select a PDF file.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const result = await importPdfNoteAction(formData);
      if (
        result?.errorMessage ||
        !("noteId" in result) ||
        !result.noteId
      ) {
        toast.error(result?.errorMessage || "Failed to import PDF.");
        event.target.value = "";
        return;
      }

      if ("note" in result && result.note) {
        upsertNoteLocal(result.note);
      }
      selectNote(result.noteId);
      toast.success("PDF imported successfully.");
      event.target.value = "";
    });
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button
        variant="secondary"
        onClick={handleTrigger}
        disabled={isPending}
        className="w-32"
      >
        {isPending ? "Importing..." : "Import PDF"}
      </Button>
    </>
  );
}
