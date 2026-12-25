"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import {
  CheckCircle2,
  Loader2,
  ThumbsDown,
  ThumbsUp,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  createSupportTicketAction,
  getMySupportTicketsAction,
  submitTicketSatisfactionAction,
} from "@/actions/support";
import { getContactEmail } from "@/lib/env";
import type {
  SupportTicketItem,
  TicketCategory,
  TicketPriority,
} from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import { Textarea } from "./textarea";
import { TicketStatusProgress } from "./TicketDetailDialog";

type Props = {
  user: { id: string; email: string; name?: string | null } | null;
  tickets: SupportTicketItem[];
};

const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: "general", label: "General" },
  { value: "bug", label: "Bug Report" },
  { value: "feature", label: "Feature Request" },
  { value: "account", label: "Account & Access" },
];

const PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export default function SupportPageClient({
  user,
  tickets: initialTickets,
}: Props) {
  const router = useRouter();
  const contactEmail = getContactEmail();
  const [email, setEmail] = useState(user?.email || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TicketCategory>("general");
  const [priority, setPriority] = useState<TicketPriority>("normal");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [tickets, setTickets] = useState(initialTickets);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) {
      toast.error("Only PNG, JPEG, WebP, or GIF screenshots are allowed");
      return;
    }

    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.6,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
      });
      const reader = new FileReader();
      reader.onload = () => setPhotoUrl(String(reader.result));
      reader.readAsDataURL(compressed);
    } catch {
      toast.error("Failed to process image");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setSubmitting(true);
    const res = await createSupportTicketAction(
      email,
      title,
      description,
      photoUrl || undefined,
      priority,
      category,
    );
    setSubmitting(false);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success("Support ticket submitted");
    setTitle("");
    setDescription("");
    setCategory("general");
    setPriority("normal");
    setPhotoUrl(null);
    const refreshed = await getMySupportTicketsAction();
    setTickets(refreshed.tickets);
  };

  const handleSatisfaction = async (ticketId: string, satisfied: boolean) => {
    const res = await submitTicketSatisfactionAction(ticketId, satisfied);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, satisfied } : t)),
      );
      toast.success("Thanks for the feedback");
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-10 px-4 py-10">
      <div className="bg-card space-y-5 rounded-xl border p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Support</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Need help with Smart Notes? Open a ticket below or email{" "}
            <a
              href={`mailto:${contactEmail}`}
              className="text-foreground underline underline-offset-4"
            >
              {contactEmail}
            </a>
            .
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="support-email">Email</Label>
              <Input
                id="support-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="support-category">Category</Label>
              <select
                id="support-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="border-input bg-background text-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
            <div className="space-y-1.5">
              <Label htmlFor="support-title">Subject</Label>
              <Input
                id="support-title"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief summary of the issue"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="support-priority">Priority</Label>
              <select
                id="support-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="border-input bg-background text-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="support-desc">Description</Label>
            <Textarea
              id="support-desc"
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, steps to reproduce, or what you'd like to see..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="support-photo">Screenshot (optional)</Label>
            <label
              htmlFor="support-photo"
              className="hover:border-foreground/40 text-muted-foreground hover:text-foreground flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-3 text-xs transition-colors"
            >
              <Upload className="size-4" />
              Attach PNG, JPEG, WebP, or GIF
              <input
                id="support-photo"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handlePhoto}
                className="sr-only"
              />
            </label>
            {photoUrl && (
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt="Attachment preview"
                  className="max-h-40 rounded-lg border object-contain"
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="bg-background absolute right-1.5 top-1.5 rounded-full border p-1 shadow-sm"
                  aria-label="Remove attachment"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>

          <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
            {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            Submit Ticket
          </Button>
        </form>
      </div>

      {tickets.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              Your Tickets
            </h2>
            <span className="text-muted-foreground text-xs tabular-nums">
              {tickets.length} total
            </span>
          </div>

          {tickets.map((t) => (
            <div key={t.id} className="bg-card space-y-4 rounded-xl border p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{t.title}</p>
                    <span className="bg-muted text-foreground rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize">
                      {t.category}
                    </span>
                    <span
                      className={
                        t.priority === "urgent"
                          ? "bg-foreground text-background rounded-full px-2 py-0.5 text-[10px] font-medium capitalize"
                          : "text-muted-foreground rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize"
                      }
                    >
                      {t.priority}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Opened {formatShortDate(t.createdAt)}
                    {t.handledBy && (
                      <>
                        {" "}
                        · Handled by{" "}
                        <span className="text-foreground font-medium">
                          {t.handledBy.name || t.handledBy.email}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="bg-muted/30 rounded-lg border p-3">
                <TicketStatusProgress status={t.status} />
              </div>

              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                {t.description}
              </p>

              {t.photoUrl && (
                <button
                  type="button"
                  onClick={() => setLightboxSrc(t.photoUrl)}
                  className="hover:border-foreground/50 block overflow-hidden rounded-lg border transition-colors"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.photoUrl}
                    alt="Ticket attachment"
                    className="max-h-36 w-auto object-contain"
                  />
                </button>
              )}

              {t.solution && (
                <div className="bg-muted/40 space-y-1 rounded-lg border p-3.5 text-sm">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                    <CheckCircle2 className="size-3.5" />
                    Staff Reply
                  </p>
                  <p className="text-muted-foreground whitespace-pre-wrap text-xs leading-relaxed">
                    {t.solution}
                  </p>
                </div>
              )}

              {t.status === "complete" && (
                <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-xs">
                  {t.satisfied === null ? (
                    <>
                      <span className="text-muted-foreground">
                        Was this resolution helpful?
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleSatisfaction(t.id, true)}
                      >
                        <ThumbsUp className="mr-1.5 size-3.5" />
                        Yes
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleSatisfaction(t.id, false)}
                      >
                        <ThumbsDown className="mr-1.5 size-3.5" />
                        No
                      </Button>
                    </>
                  ) : (
                    <span className="text-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium">
                      {t.satisfied ? (
                        <>
                          <ThumbsUp className="size-3" /> Marked as helpful
                        </>
                      ) : (
                        <>
                          <ThumbsDown className="size-3" /> Marked as not helpful
                        </>
                      )}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged screenshot"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
            aria-label="Close lightbox"
          >
            <X className="size-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxSrc}
            alt="Enlarged ticket screenshot"
            className="max-h-[90vh] max-w-[90vw] rounded-lg border border-white/10 object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
