"use client";

import { usePathname, useRouter } from "next/navigation";
import { Star, Tag as TagIcon } from "lucide-react";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import useNote from "@/hooks/useNote";
import { formatShortDate, htmlToPlainText } from "@/lib/utils";
import type { NoteItem } from "@/lib/types";

type Props = {
  note: NoteItem;
  onTogglePin?: (noteId: string) => void;
};

export default function SelectNoteButton({ note, onTogglePin }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { activeNoteId, selectNote } = useNote();
  const isActive = activeNoteId === note.id;

  const title =
    note.title?.trim() && note.title !== "No title" ? note.title : null;
  const snippet = htmlToPlainText(note.text) || "Empty note";
  const displayTitle = title || snippet;

  const handleSelect = () => {
    if (pathname === "/notes") {
      selectNote(note.id);
    } else {
      router.push(`/notes?noteId=${encodeURIComponent(note.id)}`);
    }
  };

  return (
    <div
      className={`flex min-w-0 flex-1 items-start gap-1 rounded-md px-1 py-1 transition-colors ${
        isActive ? "bg-sidebar-accent/80" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => onTogglePin?.(note.id)}
        className={`mt-1 shrink-0 p-0.5 transition-colors ${
          note.pinned
            ? "text-foreground"
            : "text-muted-foreground/40 hover:text-foreground"
        }`}
        aria-label={note.pinned ? "Unpin note" : "Pin note"}
      >
        <Star className={`size-3.5 ${note.pinned ? "fill-current" : ""}`} />
      </button>

      <SidebarMenuButton
        asChild
        className="h-fit min-w-0 flex-1 items-start gap-0 p-0.5"
      >
        <button
          type="button"
          onClick={handleSelect}
          className="flex min-w-0 flex-col text-left"
        >
          <span className="flex w-full items-center gap-1.5 truncate text-sm font-medium">
            {note.isCollaborative && (
              <span
                className="bg-foreground size-1.5 shrink-0 rounded-full"
                title="Collaborative"
              />
            )}
            <span className="truncate">{displayTitle}</span>
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {note.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="bg-muted text-foreground inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[10px]"
              >
                <TagIcon className="size-2.5" />
                {tag}
              </span>
            ))}
            {note.tags.length > 2 && (
              <span className="text-muted-foreground text-[10px]">
                +{note.tags.length - 2}
              </span>
            )}
            <span className="text-muted-foreground text-[10px]">
              {formatShortDate(note.updatedAt)}
            </span>
          </div>
        </button>
      </SidebarMenuButton>
    </div>
  );
}
