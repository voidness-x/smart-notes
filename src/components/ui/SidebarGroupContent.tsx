"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Fuse from "fuse.js";
import { toast } from "sonner";
import {
  Archive,
  BookOpen,
  FileText,
  FolderPlus,
  Loader2,
  SearchIcon,
  Star,
  Tag as TagIcon,
  Trash2,
  X,
} from "lucide-react";
import { SidebarGroupContent as SidebarGroupContentCN } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  createNotebookAction,
  deleteNotebookAction,
} from "@/actions/notebooks";
import { togglePinAction } from "@/actions/notes";
import useNote from "@/hooks/useNote";
import type { NotebookItem, NoteItem } from "@/lib/types";
import SelectNoteButton from "./SelectNoteButton";
import DeleteNoteButton from "./DeleteNoteButton";

type ViewFilter = "all" | "pinned" | "archived";

const NOTEBOOK_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
];

type Props = {
  notes: NoteItem[];
  notebooks: NotebookItem[];
};

export default function SidebarGroupContent({ notes, notebooks }: Props) {
  const router = useRouter();
  const noteIdParam = useSearchParams().get("noteId") || "";
  const { noteText, noteTitle, noteTags } = useNote();

  const [searchText, setSearchText] = useState("");
  const [view, setView] = useState<ViewFilter>("all");
  const [selectedNotebookId, setSelectedNotebookId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [pinOverrides, setPinOverrides] = useState<Record<string, boolean>>({});
  const [showNewNotebook, setShowNewNotebook] = useState(false);
  const [newNotebookName, setNewNotebookName] = useState("");
  const [newNotebookColor, setNewNotebookColor] = useState(NOTEBOOK_COLORS[0]);
  const [isPending, startTransition] = useTransition();

  const mergedNotes = useMemo(() => {
    return notes
      .filter((note) => !deletedIds.has(note.id))
      .map((note) => {
        const pinned = pinOverrides[note.id] ?? note.pinned;
        if (note.id !== noteIdParam) return { ...note, pinned };
        return {
          ...note,
          pinned,
          text: noteText || note.text,
          title: noteTitle || note.title,
          tags: noteTags.length > 0 ? noteTags : note.tags,
        };
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [notes, deletedIds, pinOverrides, noteIdParam, noteText, noteTitle, noteTags]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const note of mergedNotes) {
      if (!note.archived) note.tags.forEach((tag) => set.add(tag));
    }
    return Array.from(set).sort();
  }, [mergedNotes]);

  const fuse = useMemo(
    () => new Fuse(mergedNotes, { keys: ["title", "text", "tags"], threshold: 0.4 }),
    [mergedNotes],
  );

  const filteredNotes = useMemo(() => {
    let list = mergedNotes.filter((note) => {
      if (view === "archived") return note.archived;
      if (note.archived) return false;
      if (view === "pinned") return note.pinned;
      return true;
    });

    if (selectedNotebookId) {
      list = list.filter((note) => note.notebookId === selectedNotebookId);
    }
    if (selectedTag) {
      list = list.filter((note) => note.tags.includes(selectedTag));
    }
    if (searchText.trim()) {
      const ids = new Set(fuse.search(searchText.trim()).map((r) => r.item.id));
      list = list.filter((note) => ids.has(note.id));
    }
    return list;
  }, [mergedNotes, view, selectedNotebookId, selectedTag, searchText, fuse]);

  const handleTogglePin = async (noteId: string) => {
    const current = mergedNotes.find((n) => n.id === noteId)?.pinned ?? false;
    setPinOverrides((prev) => ({ ...prev, [noteId]: !current }));
    const result = await togglePinAction(noteId);
    if (result.errorMessage) {
      setPinOverrides((prev) => ({ ...prev, [noteId]: current }));
      toast.error(result.errorMessage);
    } else {
      router.refresh();
    }
  };

  const handleCreateNotebook = () => {
    const trimmed = newNotebookName.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const result = await createNotebookAction(trimmed, newNotebookColor);
      if (result.errorMessage) {
        toast.error(result.errorMessage);
        return;
      }
      setNewNotebookName("");
      setShowNewNotebook(false);
      toast.success("Notebook created");
      router.refresh();
    });
  };

  const handleDeleteNotebook = (id: string, name: string) => {
    startTransition(async () => {
      const result = await deleteNotebookAction(id);
      if (result.errorMessage) {
        toast.error(result.errorMessage);
        return;
      }
      if (selectedNotebookId === id) setSelectedNotebookId(null);
      toast.success(`Deleted notebook "${name}"`);
      router.refresh();
    });
  };

  return (
    <SidebarGroupContentCN className="flex h-full flex-col gap-3">
      <div className="relative flex items-center">
        <SearchIcon className="text-muted-foreground absolute left-2 size-4" />
        <Input
          className="bg-muted pl-8"
          placeholder="Search notes..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: "all", label: "All", icon: FileText },
            { id: "pinned", label: "Pinned", icon: Star },
            { id: "archived", label: "Archive", icon: Archive },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={view === id ? "secondary" : "ghost"}
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => setView(id)}
          >
            <Icon className="size-3" />
            {label}
          </Button>
        ))}
      </div>

      <div className="space-y-1.5 border-y py-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide">
            <BookOpen className="size-3" />
            Notebooks
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="size-6 p-0"
            onClick={() => setShowNewNotebook((prev) => !prev)}
            aria-label="Create notebook"
          >
            {showNewNotebook ? <X className="size-3.5" /> : <FolderPlus className="size-3.5" />}
          </Button>
        </div>

        {showNewNotebook && (
          <div className="space-y-2 rounded-md border p-2">
            <Input
              value={newNotebookName}
              onChange={(e) => setNewNotebookName(e.target.value)}
              placeholder="Notebook name..."
              className="h-7 text-xs"
              maxLength={60}
              onKeyDown={(e) => e.key === "Enter" && handleCreateNotebook()}
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {NOTEBOOK_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewNotebookColor(color)}
                    className={`size-4 rounded-full border ${
                      newNotebookColor === color ? "ring-primary ring-2 ring-offset-1" : ""
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
              <Button
                type="button"
                size="sm"
                className="h-6 px-2 text-xs"
                disabled={isPending || !newNotebookName.trim()}
                onClick={handleCreateNotebook}
              >
                {isPending ? <Loader2 className="size-3 animate-spin" /> : "Add"}
              </Button>
            </div>
          </div>
        )}

        {notebooks.length > 0 && (
          <div className="space-y-0.5">
            {notebooks.map((nb) => {
              const active = selectedNotebookId === nb.id;
              return (
                <div
                  key={nb.id}
                  className={`group flex items-center justify-between rounded-md px-2 py-1 text-xs ${
                    active ? "bg-sidebar-accent font-medium" : "hover:bg-sidebar-accent/50"
                  }`}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() => {
                      setSelectedNotebookId(active ? null : nb.id);
                      if (view === "archived") setView("all");
                    }}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: nb.color }}
                    />
                    <span className="truncate">{nb.name}</span>
                    <span className="text-muted-foreground ml-auto text-[10px]">
                      {nb._count?.notes ?? 0}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNotebook(nb.id, nb.name)}
                    className="text-muted-foreground hover:text-destructive ml-1 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-label={`Delete notebook ${nb.name}`}
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedTag && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setSelectedTag(null)}
              className="h-6 px-2 text-xs"
            >
              {selectedTag}
              <X className="ml-1 size-3" />
            </Button>
          )}
          {allTags
            .filter((tag) => tag !== selectedTag)
            .slice(0, 8)
            .map((tag) => (
              <Button
                key={tag}
                variant="outline"
                size="sm"
                onClick={() => setSelectedTag(tag)}
                className="h-6 px-2 text-xs"
              >
                <TagIcon className="mr-1 size-3" />
                {tag}
              </Button>
            ))}
        </div>
      )}

      <div className="space-y-1 overflow-y-auto pb-4">
        {filteredNotes.map((note) => (
          <div
            key={note.id}
            className="group relative flex items-center justify-between rounded-md border border-transparent px-1 py-0.5 hover:border-border"
          >
            <SelectNoteButton note={note} onTogglePin={handleTogglePin} />
            <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <DeleteNoteButton
                noteId={note.id}
                deleteNoteLocally={(id) =>
                  setDeletedIds((prev) => {
                    const next = new Set(prev);
                    next.add(id);
                    return next;
                  })
                }
                allNotes={mergedNotes}
              />
            </div>
          </div>
        ))}
        {filteredNotes.length === 0 && (
          <p className="text-muted-foreground px-2 py-4 text-center text-xs">
            No notes match the current filter.
          </p>
        )}
      </div>
    </SidebarGroupContentCN>
  );
}
