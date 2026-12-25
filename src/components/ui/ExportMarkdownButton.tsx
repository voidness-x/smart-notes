"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import useNote from "@/hooks/useNote";
import { htmlToMarkdown, toSafeFileName } from "@/lib/markdown";
import { Button } from "./button";

type Props = {
  noteId: string;
};

export default function ExportMarkdownButton({ noteId }: Props) {
  const { noteTitle, noteText } = useNote();

  const handleExport = () => {
    if (!noteId) return;
    const markdown = htmlToMarkdown(noteTitle, noteText);
    if (!markdown) {
      toast.error("Note is empty");
      return;
    }

    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${toSafeFileName(noteTitle)}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.success("Markdown downloaded");
  };

  return (
    <Button
      variant="outline"
      onClick={handleExport}
      disabled={!noteId}
      className="gap-1.5"
    >
      <Download className="size-4" />
      Export MD
    </Button>
  );
}
