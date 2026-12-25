"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import Fuse from "fuse.js";
import { v4 as uuidv4 } from "uuid";
import { toast } from "sonner";
import {
  FilePlus2,
  FileText,
  HelpCircle,
  Moon,
  Search,
  Shield,
  Star,
  Sun,
} from "lucide-react";
import { createNoteAction } from "@/actions/notes";
import useNote from "@/hooks/useNote";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Input } from "./input";

type Props = {
  isStaff?: boolean;
};

export default function CommandPalette({ isStaff = false }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { notes, userId, selectNote, upsertNoteLocal, removeNoteLocal } =
    useNote();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.archived),
    [notes],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const fuse = useMemo(
    () => new Fuse(activeNotes, { keys: ["title", "tags"], threshold: 0.4 }),
    [activeNotes],
  );

  const matchedNotes = useMemo(() => {
    if (!query.trim()) return activeNotes.slice(0, 6);
    return fuse
      .search(query.trim())
      .slice(0, 8)
      .map((r) => r.item);
  }, [activeNotes, query, fuse]);

  const runAndClose = (fn: () => void | Promise<void>) => {
    setOpen(false);
    setQuery("");
    void fn();
  };

  const handleOpenNote = (noteId: string) => {
    if (pathname === "/notes") {
      selectNote(noteId);
    } else {
      router.push(`/notes?noteId=${encodeURIComponent(noteId)}`);
    }
  };

  const handleNewNote = async () => {
    const id = uuidv4();
    const now = new Date().toISOString();
    if (userId && pathname === "/notes") {
      upsertNoteLocal({
        id,
        title: "No title",
        text: "",
        tags: [],
        pinned: false,
        archived: false,
        isCollaborative: false,
        authorId: userId,
        notebookId: null,
        createdAt: now,
        updatedAt: now,
      });
      selectNote(id);
      const res = await createNoteAction(id);
      if (res.errorMessage) {
        removeNoteLocal(id);
        toast.error(res.errorMessage);
      }
      return;
    }

    const res = await createNoteAction(id);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    router.push(`/notes?noteId=${id}`);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hidden h-8 gap-2 rounded-lg px-2.5 text-xs md:inline-flex"
      >
        <Search className="size-3.5" />
        <span>Search...</span>
        <kbd className="bg-muted rounded border px-1.5 py-0.5 font-mono text-[10px]">
          ⌘K
        </kbd>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        className="size-8 md:hidden"
        aria-label="Open command palette"
      >
        <Search className="size-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="sr-only">
            <DialogTitle>Command Palette</DialogTitle>
            <DialogDescription>
              Quickly search notes or run workspace actions.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center border-b px-3">
            <Search className="text-muted-foreground mr-2 size-4 shrink-0" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes or jump to an action..."
              className="h-11 border-none bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
              autoFocus
            />
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto p-2">
            <div>
              <p className="text-muted-foreground px-2 pb-1 font-mono text-[10px] uppercase tracking-wider">
                Notes
              </p>
              {matchedNotes.length === 0 ? (
                <p className="text-muted-foreground px-2 py-2 text-xs">
                  No matching notes.
                </p>
              ) : (
                matchedNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => runAndClose(() => handleOpenNote(note.id))}
                    className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
                  >
                    <FileText className="text-muted-foreground size-4 shrink-0" />
                    <span className="truncate">
                      {note.title && note.title !== "No title"
                        ? note.title
                        : "Untitled note"}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="border-t pt-2">
              <p className="text-muted-foreground px-2 pb-1 font-mono text-[10px] uppercase tracking-wider">
                Actions
              </p>
              <button
                type="button"
                onClick={() => runAndClose(handleNewNote)}
                className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
              >
                <FilePlus2 className="text-muted-foreground size-4" />
                Create New Note
              </button>
              <button
                type="button"
                onClick={() =>
                  runAndClose(() =>
                    setTheme(resolvedTheme === "dark" ? "light" : "dark"),
                  )
                }
                className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="text-muted-foreground size-4" />
                ) : (
                  <Moon className="text-muted-foreground size-4" />
                )}
                Toggle Theme
              </button>
              <button
                type="button"
                onClick={() => runAndClose(() => router.push("/support"))}
                className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
              >
                <HelpCircle className="text-muted-foreground size-4" />
                Open Support
              </button>
              <button
                type="button"
                onClick={() => runAndClose(() => router.push("/reviews"))}
                className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
              >
                <Star className="text-muted-foreground size-4" />
                Open Reviews
              </button>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => runAndClose(() => router.push("/control"))}
                  className="hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
                >
                  <Shield className="text-muted-foreground size-4" />
                  Open Control Panel
                </button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
