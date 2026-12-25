"use client";

import { createContext, useState } from "react";

type NoteProviderContextType = {
  activeNoteId: string;
  setActiveNoteId: (id: string) => void;
  noteText: string;
  setNoteText: (noteText: string) => void;
  noteTitle: string;
  setNoteTitle: (noteTitle: string) => void;
  noteTags: string[];
  setNoteTags: (tags: string[]) => void;
};

export const NoteProviderContext = createContext<NoteProviderContextType>({
  activeNoteId: "",
  setActiveNoteId: () => {},
  noteText: "",
  setNoteText: () => {},
  noteTitle: "",
  setNoteTitle: () => {},
  noteTags: [],
  setNoteTags: () => {},
});

export default function NoteProvider({ children }: { children: React.ReactNode }) {
  const [activeNoteId, setActiveNoteId] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteTags, setNoteTags] = useState<string[]>([]);

  return (
    <NoteProviderContext.Provider
      value={{
        activeNoteId,
        setActiveNoteId,
        noteText,
        setNoteText,
        noteTitle,
        setNoteTitle,
        noteTags,
        setNoteTags,
      }}
    >
      {children}
    </NoteProviderContext.Provider>
  );
}
