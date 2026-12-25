"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import imageCompression from "browser-image-compression";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  Copy,
  Maximize2,
  Minimize2,
  Pin,
  PinOff,
  Tag as TagIcon,
  X,
} from "lucide-react";
import {
  duplicateNoteAction,
  moveNoteToNotebookAction,
  toggleArchiveAction,
  togglePinAction,
  updateNoteAction,
  updateNoteTagsAction,
  updateNoteTitleAction,
} from "@/actions/notes";
import { debounceTimeout } from "@/lib/constants";
import useNote from "@/hooks/useNote";
import { useRealtimeNote } from "@/hooks/useRealtimeNote";
import { htmlToPlainText } from "@/lib/utils";
import { Button } from "./button";
import { Input } from "./input";
import EditorToolbar from "./EditorToolbar";

function computeStats(plainText: string) {
  const words = plainText.trim().split(/\s+/).filter(Boolean).length;
  const chars = plainText.replace(/\s/g, "").length;
  return { words, chars, readingMinutes: Math.max(1, Math.ceil(words / 200)) };
}

type PendingSave = {
  noteId: string;
  html?: string;
  title?: string;
};

export default function NoteTextInput() {
  const {
    userId,
    activeNote,
    activeNoteId,
    notebooks,
    updateNoteLocal,
    upsertNoteLocal,
    selectNote,
  } = useNote();

  const noteId = activeNote?.id ?? "";
  const isAuthor = Boolean(activeNote && userId && activeNote.authorId === userId);
  const isCollaborative = activeNote?.isCollaborative ?? false;
  const title = activeNote?.title === "No title" ? "" : (activeNote?.title ?? "");
  const tags = useMemo(() => activeNote?.tags ?? [], [activeNote?.tags]);
  const pinned = activeNote?.pinned ?? false;
  const archived = activeNote?.archived ?? false;
  const notebookId = activeNote?.notebookId ?? "";

  const textSaveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const titleSaveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const statusClearRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSwitchingRef = useRef(false);
  const isRemoteUpdateRef = useRef(false);
  const pendingSaveRef = useRef<PendingSave | null>(null);
  const activeNoteIdRef = useRef(noteId);
  const activeNoteTextRef = useRef(activeNote?.text ?? "");

  const [tagInput, setTagInput] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "">("");
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [duplicating, setDuplicating] = useState(false);

  const stats = useMemo(
    () => computeStats(htmlToPlainText(activeNote?.text ?? "")),
    [activeNote?.text],
  );

  const flushPendingSave = useCallback(() => {
    clearTimeout(textSaveRef.current);
    clearTimeout(titleSaveRef.current);
    const pending = pendingSaveRef.current;
    if (!pending) return;
    pendingSaveRef.current = null;
    if (pending.html !== undefined) {
      void updateNoteAction(pending.noteId, pending.html);
    }
    if (pending.title !== undefined) {
      void updateNoteTitleAction(pending.noteId, pending.title);
    }
  }, []);

  useEffect(() => {
    activeNoteTextRef.current = activeNote?.text ?? "";
  }, [activeNote?.text]);

  useEffect(() => {
    return () => {
      flushPendingSave();
      clearTimeout(statusClearRef.current);
    };
  }, [flushPendingSave]);

  const handleRealtimeChange = useCallback(
    (newText: string, newTitle?: string, newTags?: string[]) => {
      const targetId = activeNoteIdRef.current;
      if (!targetId) return;
      updateNoteLocal(targetId, {
        text: newText,
        ...(newTitle !== undefined && { title: newTitle }),
        ...(newTags !== undefined && { tags: newTags }),
        updatedAt: new Date().toISOString(),
      });
    },
    [updateNoteLocal],
  );

  const { markLocalUpdate } = useRealtimeNote(
    noteId || null,
    handleRealtimeChange,
    isCollaborative && Boolean(noteId),
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: "underline underline-offset-4" },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Start writing your note..." }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({
        inline: true,
        allowBase64: true,
        HTMLAttributes: { class: "max-w-full h-auto rounded-lg border" },
      }),
    ],
    content: activeNote?.text ?? "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "min-h-[52vh] p-5 focus:outline-none max-w-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (isSwitchingRef.current || isRemoteUpdateRef.current) return;
      const targetId = activeNoteIdRef.current;
      if (!targetId) return;

      const html = ed.getHTML();
      updateNoteLocal(targetId, {
        text: html,
        updatedAt: new Date().toISOString(),
      });

      pendingSaveRef.current = {
        ...pendingSaveRef.current,
        noteId: targetId,
        html,
      };

      setSaveStatus("saving");
      clearTimeout(textSaveRef.current);
      textSaveRef.current = setTimeout(async () => {
        if (pendingSaveRef.current?.noteId === targetId) {
          pendingSaveRef.current = {
            ...pendingSaveRef.current,
            html: undefined,
          };
        }
        markLocalUpdate();
        const result = await updateNoteAction(targetId, html);
        if (result.errorMessage) {
          toast.error(result.errorMessage);
          setSaveStatus("");
        } else {
          setSaveStatus("saved");
          clearTimeout(statusClearRef.current);
          statusClearRef.current = setTimeout(() => setSaveStatus(""), 1500);
        }
      }, debounceTimeout);
    },
  });

  // Switch active note content in-place without unmounting Tiptap (0ms switch)
  useEffect(() => {
    const prevId = activeNoteIdRef.current;
    if (prevId !== noteId) {
      flushPendingSave();
      activeNoteIdRef.current = noteId;
    }

    if (!editor) return;
    const nextHtml = activeNoteTextRef.current;
    if (editor.getHTML() !== nextHtml) {
      isSwitchingRef.current = true;
      editor.commands.setContent(nextHtml, { emitUpdate: false });
      isSwitchingRef.current = false;
    }
  }, [editor, noteId, activeNote?.text, flushPendingSave]);

  // Manual save shortcut (Cmd/Ctrl + S)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!editor || !noteId) return;
        clearTimeout(textSaveRef.current);
        clearTimeout(titleSaveRef.current);
        pendingSaveRef.current = null;
        const html = editor.getHTML();
        const normalizedTitle = title.trim() || "No title";
        setSaveStatus("saving");
        Promise.all([
          updateNoteAction(noteId, html),
          updateNoteTitleAction(noteId, normalizedTitle),
        ]).then(([textRes, titleRes]) => {
          if (textRes.errorMessage || titleRes.errorMessage) {
            toast.error(textRes.errorMessage || titleRes.errorMessage);
            setSaveStatus("");
          } else {
            setSaveStatus("saved");
            toast.success("Note saved");
            clearTimeout(statusClearRef.current);
            statusClearRef.current = setTimeout(() => setSaveStatus(""), 1500);
          }
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, noteId, title]);

  const handleTitleChange = (value: string) => {
    if (!noteId) return;
    const normalized = value.trim() || "No title";
    updateNoteLocal(noteId, {
      title: value,
      updatedAt: new Date().toISOString(),
    });

    pendingSaveRef.current = {
      ...pendingSaveRef.current,
      noteId,
      title: normalized,
    };

    clearTimeout(titleSaveRef.current);
    titleSaveRef.current = setTimeout(async () => {
      if (pendingSaveRef.current?.noteId === noteId) {
        pendingSaveRef.current = {
          ...pendingSaveRef.current,
          title: undefined,
        };
      }
      if (isCollaborative) markLocalUpdate();
      await updateNoteTitleAction(noteId, normalized);
    }, debounceTimeout);
  };

  const persistTags = async (next: string[]) => {
    if (!noteId) return;
    updateNoteLocal(noteId, { tags: next, updatedAt: new Date().toISOString() });
    if (isCollaborative) markLocalUpdate();
    const res = await updateNoteTagsAction(noteId, next);
    if (res.errorMessage) toast.error(res.errorMessage);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().toLowerCase();
    if (!clean || tags.includes(clean) || tags.length >= 20) {
      setTagInput("");
      return;
    }
    setTagInput("");
    void persistTags([...tags, clean]);
  };

  const handleAddLink = () => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Enter HTTPS URL (leave blank to remove)", prev || "");
    if (url === null) return;
    if (!url.trim()) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    if (!/^https?:\/\//i.test(url.trim())) {
      toast.error("Only http:// or https:// links are allowed");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editor) return;
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) {
      toast.error("Only PNG, JPEG, WebP, or GIF images are supported");
      return;
    }

    setIsCompressingImage(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.4,
        maxWidthOrHeight: 1400,
        useWebWorker: true,
      });
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          editor.chain().focus().setImage({ src: reader.result, alt: file.name }).run();
        }
      };
      reader.readAsDataURL(compressed);
    } catch {
      toast.error("Failed to process image");
    } finally {
      setIsCompressingImage(false);
    }
  };

  const handleTogglePin = async () => {
    if (!noteId) return;
    const prevPinned = pinned;
    updateNoteLocal(noteId, { pinned: !prevPinned });
    const res = await togglePinAction(noteId);
    if (res.errorMessage) {
      updateNoteLocal(noteId, { pinned: prevPinned });
      toast.error(res.errorMessage);
    }
  };

  const handleToggleArchive = async () => {
    if (!noteId) return;
    const prevArchived = archived;
    updateNoteLocal(noteId, { archived: !prevArchived, pinned: false });
    const res = await toggleArchiveAction(noteId);
    if (res.errorMessage) {
      updateNoteLocal(noteId, { archived: prevArchived });
      toast.error(res.errorMessage);
      return;
    }
    toast.success(!prevArchived ? "Note archived" : "Note restored");
  };

  const handleDuplicate = async () => {
    if (!noteId) return;
    flushPendingSave();
    setDuplicating(true);
    const res = await duplicateNoteAction(noteId);
    setDuplicating(false);
    if (res.errorMessage || !res.noteId || !res.note) {
      toast.error(res.errorMessage || "Failed to duplicate note");
      return;
    }
    upsertNoteLocal(res.note);
    selectNote(res.noteId);
    toast.success("Note duplicated");
  };

  const handleNotebookChange = async (value: string) => {
    if (!noteId) return;
    const prevNotebookId = notebookId || null;
    updateNoteLocal(noteId, { notebookId: value || null });
    const res = await moveNoteToNotebookAction(noteId, value || null);
    if (res.errorMessage) {
      updateNoteLocal(noteId, { notebookId: prevNotebookId });
      toast.error(res.errorMessage);
      return;
    }
    toast.success("Notebook updated");
  };

  if (!activeNoteId || !activeNote) {
    return (
      <div className="text-muted-foreground flex h-64 w-full max-w-4xl items-center justify-center rounded-xl border text-sm">
        Select a note from the sidebar or press ⌘K to search.
      </div>
    );
  }

  return (
    <div
      className={`flex w-full flex-1 flex-col gap-3 pb-8 ${
        focusMode
          ? "bg-background fixed inset-0 z-50 overflow-y-auto px-4 py-6 sm:px-10"
          : "max-w-4xl"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Untitled note..."
          className="h-11 min-w-[200px] flex-1 border-none bg-transparent px-1 text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0"
        />
        {isAuthor && notebooks.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-md border px-2 py-1">
            <BookOpen className="text-muted-foreground size-3.5" />
            <select
              value={notebookId}
              onChange={(e) => void handleNotebookChange(e.target.value)}
              className="bg-transparent text-xs focus:outline-none"
              aria-label="Notebook"
            >
              <option value="">No notebook</option>
              {notebooks.map((nb) => (
                <option key={nb.id} value={nb.id}>
                  {nb.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleTogglePin()}
          className="gap-1"
          title={pinned ? "Unpin note" : "Pin note"}
        >
          {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
          <span className="hidden sm:inline">{pinned ? "Unpin" : "Pin"}</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleDuplicate()}
          disabled={duplicating}
          className="gap-1"
          title="Duplicate note"
        >
          <Copy className="size-3.5" />
          <span className="hidden sm:inline">Copy</span>
        </Button>
        {isAuthor && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleToggleArchive()}
            className="gap-1"
            title={archived ? "Restore note" : "Archive note"}
          >
            {archived ? (
              <ArchiveRestore className="size-3.5" />
            ) : (
              <Archive className="size-3.5" />
            )}
            <span className="hidden sm:inline">{archived ? "Restore" : "Archive"}</span>
          </Button>
        )}
        <Button
          variant={focusMode ? "secondary" : "outline"}
          size="icon"
          className="size-8"
          onClick={() => setFocusMode((prev) => !prev)}
          aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
          title={focusMode ? "Exit focus mode" : "Focus mode"}
        >
          {focusMode ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="bg-muted text-foreground inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
          >
            <TagIcon className="size-2.5" />
            {tag}
            <button
              type="button"
              onClick={() => void persistTags(tags.filter((t) => t !== tag))}
              className="text-muted-foreground hover:text-destructive"
              aria-label={`Remove tag ${tag}`}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <Input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              handleAddTag();
            }
          }}
          placeholder="Add tag..."
          className="h-7 w-28 font-mono text-xs"
          maxLength={50}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleImageFile}
      />

      <div className="flex flex-1 flex-col">
        <EditorToolbar
          editor={editor}
          isCompressingImage={isCompressingImage}
          onAddLink={handleAddLink}
          onUploadImage={() => fileInputRef.current?.click()}
        />
        <EditorContent
          editor={editor}
          className="bg-card custom-scrollbar flex-1 overflow-y-auto rounded-b-xl border"
        />
      </div>

      <div className="text-muted-foreground flex items-center justify-between font-mono text-xs tabular-nums">
        <div className="flex gap-4">
          <span>{stats.words} words</span>
          <span>{stats.chars} chars</span>
          <span>{stats.readingMinutes} min read</span>
        </div>
        <span>
          {saveStatus === "saving"
            ? "Saving..."
            : saveStatus === "saved"
              ? "Saved"
              : "⌘S to save"}
        </span>
      </div>
    </div>
  );
}
