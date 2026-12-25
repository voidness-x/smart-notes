"use client";

import { Fragment, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpIcon, Sparkles } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { askAIAboutNotesAction } from "@/actions/notes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import "@/styles/ai-response.css";

const QUICK_PROMPTS = [
  "Summarize my recent notes",
  "Extract all action items",
  "What are my key takeaways?",
];

type Message = { question: string; answer?: string };

export default function AskAIButton({ user }: { user: User | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const contentRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      contentRef.current?.scrollTo({
        top: contentRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 80);
  };

  const ask = (raw: string) => {
    const question = raw.trim();
    if (!question || isPending) return;

    const index = messages.length;
    setMessages((prev) => [...prev, { question }]);
    setInput("");
    scrollToBottom();

    startTransition(async () => {
      const answer = await askAIAboutNotesAction(question);
      setMessages((prev) =>
        prev.map((m, i) => (i === index ? { ...m, answer } : m)),
      );
      scrollToBottom();
    });
  };

  const handleOpenChange = (next: boolean) => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (next) {
      setInput("");
      setMessages([]);
    }
    setOpen(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="gap-1.5">
          <Sparkles className="size-4" />
          Ask AI
        </Button>
      </DialogTrigger>
      <DialogContent
        className="custom-scrollbar flex h-[80vh] max-w-3xl flex-col overflow-y-auto"
        ref={contentRef}
      >
        <DialogHeader>
          <DialogTitle>Ask AI About Your Notes</DialogTitle>
          <DialogDescription>
            Query your active notes to summarize, find details, or extract tasks.
          </DialogDescription>
        </DialogHeader>

        {messages.length === 0 && (
          <div className="my-6 flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <Button
                key={prompt}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => ask(prompt)}
                disabled={isPending}
              >
                {prompt}
              </Button>
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col gap-5 py-2">
          {messages.map((msg, i) => (
            <Fragment key={i}>
              <p className="bg-muted text-foreground ml-auto max-w-[75%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm">
                {msg.question}
              </p>
              {msg.answer && (
                <div className="bot-response bg-muted/40 text-foreground max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed">
                  {msg.answer}
                </div>
              )}
            </Fragment>
          ))}
          {isPending && (
            <p className="text-muted-foreground animate-pulse text-sm">Thinking...</p>
          )}
        </div>

        <div className="mt-auto flex items-end gap-2 rounded-lg border p-3">
          <Textarea
            placeholder="Ask anything about your notes..."
            className="min-h-0 resize-none border-none bg-transparent p-0 shadow-none focus-visible:ring-0"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
            disabled={isPending}
          />
          <Button
            type="button"
            size="icon"
            onClick={() => ask(input)}
            disabled={isPending || !input.trim()}
            className="size-8 shrink-0 rounded-full"
            aria-label="Send question"
          >
            <ArrowUpIcon className="size-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
