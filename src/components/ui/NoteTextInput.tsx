"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import type { NotebookItem } from "@/lib/types";
import { Button } from "./button";
import { Input } from "./input";
import EditorToolbar from "./EditorToolbar";

type Props = {
  noteId: string;
  startingNoteText: string;
  startingTags?: string[];
  startingTitle?: string;
  startingPinned?: boolean;
  startingArchived?: boolean;
  startingNotebookId?: string | null;
  notebooks?: NotebookItem[];
  isAuthor?: boolean;
  isCollaborative?: boolean;
};

function computeStats(plainText: string) {
  const words = plainText.trim().split(/\s+/).filter(Boolean).length;
  const chars = plainText.replace(/\s/g, "").length;
  return { words, chars, readingMinutes: Math.max(1, Math.ceil(words / 200)) };
}

export default function NoteTextInput({
  noteId,
  startingNoteText,
  startingTags = [],
  startingTitle = "",
  startingPinned = false,
  startingArchived = false,
  startingNotebookId = null,
  notebooks = [],
  isAuthor = false,
  isCollaborative = false,
}: Props) {
  const router = useRouter();
  const noteIdParam = useSearchParams().get("noteId") || "";
  const { setActiveNoteId, setNoteText, setNoteTitle, setNoteTags } = useNote();

  const textSaveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const titleSaveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const syncRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isRemoteUpdateRef = useRef(false);

  const [title, setTitle] = useState(startingTitle === "No title" ? "" : startingTitle);
  const [tags, setTags] = useState<string[]>(startingTags);
  const [tagInput, setTagInput] = useState("");
  const [pinned, setPinned] = useState(startingPinned);
  const [archived, setArchived] = useState(startingArchived);
  const [notebookId, setNotebookId] = useState<string>(startingNotebookId ?? "");
  const [saveStatus, setSaveStatus] = useState<"saving" | "saved" | "">("");
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [stats, setStats] = useState({ words: 0, chars: 0, readingMinutes: 1 });

  useEffect(() => {
    setActiveNoteId(noteId);
    setNoteText(startingNoteText);
    setNoteTitle(startingTitle || "No title");
    setNoteTags(startingTags);
    return () => {
      clearTimeout(textSaveRef.current);
      clearTimeout(titleSaveRef.current);
      clearTimeout(syncRef.current);
    };
  }, [
    noteId,
    startingNoteText,
    startingTitle,
    startingTags,
    setActiveNoteId,
    setNoteText,
    setNoteTitle,
    setNoteTags,
  ]);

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
    content: startingNoteText,
    immediatelyRender: false,
    onCreate: ({ editor: ed }) => {
      setStats(computeStats(ed.getText()));
    },
    editorProps: {
      attributes: {
        class: "min-h-[52vh] p-5 focus:outline-none max-w-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (isRemoteUpdateRef.current) return;
      const html = ed.getHTML();
      setStats(computeStats(ed.getText()));

      clearTimeout(syncRef.current);
      syncRef.current = setTimeout(() => setNoteText(html), 120);

      setSaveStatus("saving");
      clearTimeout(textSaveRef.current);
      textSaveRef.current = setTimeout(async () => {
        if (isCollaborative && noteIdParam === noteId) markLocalUpdate();
        const result = await updateNoteAction(noteId, html);
        if (result.errorMessage) {
          toast.error(result.errorMessage);
          setSaveStatus("");
        } else {
          setSaveStatus("saved");
          setTimeout(() => setSaveStatus(""), 1500);
        }
      }, debounceTimeout);
    },
  });

  const handleRealtimeChange = useCallback(
    (newText: string, newTitle?: string, newTags?: string[]) => {
      if (!editor || noteIdParam !== noteId) return;
      isRemoteUpdateRef.current = true;
      if (newText !== editor.getHTML()) {
        editor.commands.setContent(newText, { emitUpdate: false });
        setStats(computeStats(editor.getText()));
        setNoteText(newText);
      }
      if (newTitle !== undefined) {
        setTitle(newTitle === "No title" ? "" : newTitle);
        setNoteTitle(newTitle);
      }
      if (newTags) {
        setTags(newTags);
        setNoteTags(newTags);
      }
      setTimeout(() => {
        isRemoteUpdateRef.current = false;
      }, 50);
    },
    [editor, noteId, noteIdParam, setNoteText, setNoteTitle, setNoteTags],
  );

  const { markLocalUpdate } = useRealtimeNote(
    noteId || null,
    handleRealtimeChange,
    isCollaborative && Boolean(noteId),
  );

  // Manual save shortcut (Cmd/Ctrl + S)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!editor || !noteId) return;
        clearTimeout(textSaveRef.current);
        clearTimeout(titleSaveRef.current);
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
            setTimeout(() => setSaveStatus(""), 1500);
          }
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, noteId, title]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    const normalized = value.trim() || "No title";
    if (noteIdParam === noteId) setNoteTitle(normalized);

    clearTimeout(titleSaveRef.current);
    titleSaveRef.current = setTimeout(async () => {
      if (isCollaborative && noteIdParam === noteId) markLocalUpdate();
      await updateNoteTitleAction(noteId, normalized);
    }, debounceTimeout);
  };

  const persistTags = async (next: string[]) => {
    setTags(next);
    setNoteTags(next);
    if (isCollaborative && noteIdParam === noteId) markLocalUpdate();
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
    const res = await togglePinAction(noteId);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    if ("pinned" in res && typeof res.pinned === "boolean") setPinned(res.pinned);
    router.refresh();
  };

  const handleToggleArchive = async () => {
    const res = await toggleArchiveAction(noteId);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    if ("archived" in res && typeof res.archived === "boolean") {
      setArchived(res.archived);
      toast.success(res.archived ? "Note archived" : "Note restored");
    }
    router.refresh();
  };

  const handleDuplicate = async () => {
    setDuplicating(true);
    const res = await duplicateNoteAction(noteId);
    setDuplicating(false);
    if (res.errorMessage || !res.noteId) {
      toast.error(res.errorMessage || "Failed to duplicate note");
      return;
    }
    toast.success("Note duplicated");
    router.push(`/notes?noteId=${res.noteId}`);
    router.refresh();
  };

  const handleNotebookChange = async (value: string) => {
    setNotebookId(value);
    const res = await moveNoteToNotebookAction(noteId, value || null);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success("Notebook updated");
    router.refresh();
  };

  if (!noteId) {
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
