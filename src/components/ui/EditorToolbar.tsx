"use client";

import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading1,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Strikethrough,
  Underline as UnderlineIcon,
} from "lucide-react";
import { Button } from "./button";

type Props = {
  editor: Editor | null;
  isCompressingImage: boolean;
  onAddLink: () => void;
  onUploadImage: () => void;
};

export default function EditorToolbar({
  editor,
  isCompressingImage,
  onAddLink,
  onUploadImage,
}: Props) {
  if (!editor) return null;

  const actions = [
    { icon: Bold, label: "Bold", active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { icon: Italic, label: "Italic", active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { icon: UnderlineIcon, label: "Underline", active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    { icon: Strikethrough, label: "Strike", active: editor.isActive("strike"), run: () => editor.chain().focus().toggleStrike().run() },
    { icon: Heading1, label: "Heading 1", active: editor.isActive("heading", { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { icon: Heading2, label: "Heading 2", active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { icon: List, label: "Bullet list", active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, label: "Ordered list", active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
    { icon: AlignLeft, label: "Align left", active: editor.isActive({ textAlign: "left" }), run: () => editor.chain().focus().setTextAlign("left").run() },
    { icon: AlignCenter, label: "Align center", active: editor.isActive({ textAlign: "center" }), run: () => editor.chain().focus().setTextAlign("center").run() },
    { icon: AlignRight, label: "Align right", active: editor.isActive({ textAlign: "right" }), run: () => editor.chain().focus().setTextAlign("right").run() },
    { icon: Code, label: "Code block", active: editor.isActive("codeBlock"), run: () => editor.chain().focus().toggleCodeBlock().run() },
  ];

  return (
    <div className="bg-muted/30 flex flex-wrap items-center gap-1 rounded-t-md border border-b-0 p-1.5">
      {actions.map(({ icon: Icon, label, active, run }) => (
        <Button
          key={label}
          type="button"
          size="sm"
          variant={active ? "secondary" : "ghost"}
          onClick={run}
          className="size-8 p-0"
          aria-label={label}
          title={label}
        >
          <Icon className="size-4" />
        </Button>
      ))}
      <Button
        type="button"
        size="sm"
        variant={editor.isActive("link") ? "secondary" : "ghost"}
        onClick={onAddLink}
        className="size-8 p-0"
        aria-label="Add link"
        title="Add link"
      >
        <LinkIcon className="size-4" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={onUploadImage}
        disabled={isCompressingImage}
        className="size-8 p-0"
        aria-label="Insert image"
        title="Insert image"
      >
        {isCompressingImage ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ImageIcon className="size-4" />
        )}
      </Button>
    </div>
  );
}
