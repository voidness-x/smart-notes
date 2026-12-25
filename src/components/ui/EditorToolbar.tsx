"use client";

import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code,
  Heading1,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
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
    { icon: Undo2, label: "Undo", active: false, disabled: !editor.can().undo(), run: () => editor.chain().focus().undo().run() },
    { icon: Redo2, label: "Redo", active: false, disabled: !editor.can().redo(), run: () => editor.chain().focus().redo().run() },
    { icon: Bold, label: "Bold", active: editor.isActive("bold"), disabled: false, run: () => editor.chain().focus().toggleBold().run() },
    { icon: Italic, label: "Italic", active: editor.isActive("italic"), disabled: false, run: () => editor.chain().focus().toggleItalic().run() },
    { icon: UnderlineIcon, label: "Underline", active: editor.isActive("underline"), disabled: false, run: () => editor.chain().focus().toggleUnderline().run() },
    { icon: Strikethrough, label: "Strike", active: editor.isActive("strike"), disabled: false, run: () => editor.chain().focus().toggleStrike().run() },
    { icon: Heading1, label: "Heading 1", active: editor.isActive("heading", { level: 1 }), disabled: false, run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { icon: Heading2, label: "Heading 2", active: editor.isActive("heading", { level: 2 }), disabled: false, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { icon: List, label: "Bullet list", active: editor.isActive("bulletList"), disabled: false, run: () => editor.chain().focus().toggleBulletList().run() },
    { icon: ListOrdered, label: "Ordered list", active: editor.isActive("orderedList"), disabled: false, run: () => editor.chain().focus().toggleOrderedList().run() },
    { icon: CheckSquare, label: "Checklist", active: editor.isActive("taskList"), disabled: false, run: () => editor.chain().focus().toggleTaskList().run() },
    { icon: Quote, label: "Quote", active: editor.isActive("blockquote"), disabled: false, run: () => editor.chain().focus().toggleBlockquote().run() },
    { icon: Code, label: "Code block", active: editor.isActive("codeBlock"), disabled: false, run: () => editor.chain().focus().toggleCodeBlock().run() },
    { icon: Minus, label: "Divider", active: false, disabled: false, run: () => editor.chain().focus().setHorizontalRule().run() },
    { icon: AlignLeft, label: "Align left", active: editor.isActive({ textAlign: "left" }), disabled: false, run: () => editor.chain().focus().setTextAlign("left").run() },
    { icon: AlignCenter, label: "Align center", active: editor.isActive({ textAlign: "center" }), disabled: false, run: () => editor.chain().focus().setTextAlign("center").run() },
    { icon: AlignRight, label: "Align right", active: editor.isActive({ textAlign: "right" }), disabled: false, run: () => editor.chain().focus().setTextAlign("right").run() },
  ];

  return (
    <div className="bg-muted/30 flex flex-wrap items-center gap-0.5 rounded-t-xl border border-b-0 p-1.5">
      {actions.map(({ icon: Icon, label, active, disabled, run }) => (
        <Button
          key={label}
          type="button"
          size="sm"
          variant={active ? "secondary" : "ghost"}
          onClick={run}
          disabled={disabled}
          className={`size-8 p-0 ${active ? "text-foreground" : "text-muted-foreground"}`}
          aria-label={label}
          title={label}
        >
          <Icon className="size-3.5" />
        </Button>
      ))}
      <Button
        type="button"
        size="sm"
        variant={editor.isActive("link") ? "secondary" : "ghost"}
        onClick={onAddLink}
        className="text-muted-foreground size-8 p-0"
        aria-label="Add link"
        title="Add link"
      >
        <LinkIcon className="size-3.5" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={onUploadImage}
        disabled={isCompressingImage}
        className="text-muted-foreground size-8 p-0"
        aria-label="Insert image"
        title="Insert image"
      >
        {isCompressingImage ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <ImageIcon className="size-3.5" />
        )}
      </Button>
    </div>
  );
}
