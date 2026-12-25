"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { NotebookItem, NoteItem } from "@/lib/types";

type NoteProviderContextType = {
  userId: string | null;
  notes: NoteItem[];
  notebooks: NotebookItem[];
  setNotebooks: React.Dispatch<React.SetStateAction<NotebookItem[]>>;
  activeNoteId: string;
  activeNote: NoteItem | null;
  selectNote: (id: string) => void;
  replaceUrlNoteId: (id: string) => void;
  upsertNoteLocal: (note: NoteItem) => void;
  updateNoteLocal: (id: string, patch: Partial<NoteItem>) => void;
  removeNoteLocal: (id: string) => void;
  noteText: string;
  noteTitle: string;
  noteTags: string[];
};

const defaultContext: NoteProviderContextType = {
  userId: null,
  notes: [],
  notebooks: [],
  setNotebooks: () => {},
  activeNoteId: "",
  activeNote: null,
  selectNote: () => {},
  replaceUrlNoteId: () => {},
  upsertNoteLocal: () => {},
  updateNoteLocal: () => {},
  removeNoteLocal: () => {},
  noteText: "",
  noteTitle: "",
  noteTags: [],
};

export const NoteProviderContext =
  createContext<NoteProviderContextType>(defaultContext);

type Props = {
  children: React.ReactNode;
  initialNotes?: NoteItem[];
  initialNotebooks?: NotebookItem[];
  userId?: string | null;
};

function sortNotes(list: NoteItem[]): NoteItem[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export default function NoteProvider({
  children,
  initialNotes = [],
  initialNotebooks = [],
  userId = null,
}: Props) {
  const [notes, setNotes] = useState<NoteItem[]>(() => sortNotes(initialNotes));
  const [notebooks, setNotebooks] = useState<NotebookItem[]>(initialNotebooks);
  const [activeNoteId, setActiveNoteId] = useState<string>(() => {
    const firstActive = initialNotes.find((n) => !n.archived) ?? initialNotes[0];
    return firstActive?.id ?? "";
  });

  const selectNote = useCallback((id: string) => {
    setActiveNoteId(id);
    if (typeof window !== "undefined") {
      const url = id ? `/notes?noteId=${encodeURIComponent(id)}` : "/notes";
      if (window.location.pathname + window.location.search !== url) {
        window.history.pushState(null, "", url);
      }
    }
  }, []);

  const replaceUrlNoteId = useCallback((id: string) => {
    setActiveNoteId(id);
    if (typeof window !== "undefined") {
      const url = id ? `/notes?noteId=${encodeURIComponent(id)}` : "/notes";
      if (window.location.pathname + window.location.search !== url) {
        window.history.replaceState(null, "", url);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("noteId") || "";
      if (id) setActiveNoteId(id);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const upsertNoteLocal = useCallback((note: NoteItem) => {
    setNotes((prev) => {
      const idx = prev.findIndex((n) => n.id === note.id);
      if (idx === -1) return sortNotes([note, ...prev]);
      const next = [...prev];
      next[idx] = note;
      return sortNotes(next);
    });
  }, []);

  const updateNoteLocal = useCallback((id: string, patch: Partial<NoteItem>) => {
    setNotes((prev) => {
      const idx = prev.findIndex((n) => n.id === id);
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], ...patch };
      return sortNotes(next);
    });
  }, []);

  const removeNoteLocal = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  const noteText = activeNote?.text ?? "";
  const noteTitle = activeNote?.title ?? "No title";
  const noteTags = useMemo(() => activeNote?.tags ?? [], [activeNote?.tags]);

  const value = useMemo<NoteProviderContextType>(
    () => ({
      userId,
      notes,
      notebooks,
      setNotebooks,
      activeNoteId,
      activeNote,
      selectNote,
      replaceUrlNoteId,
      upsertNoteLocal,
      updateNoteLocal,
      removeNoteLocal,
      noteText,
      noteTitle,
      noteTags,
    }),
    [
      userId,
      notes,
      notebooks,
      activeNoteId,
      activeNote,
      selectNote,
      replaceUrlNoteId,
      upsertNoteLocal,
      updateNoteLocal,
      removeNoteLocal,
      noteText,
      noteTitle,
      noteTags,
    ],
  );

  return (
    <NoteProviderContext.Provider value={value}>
      {children}
    </NoteProviderContext.Provider>
  );
}
