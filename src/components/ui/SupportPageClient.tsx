"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { CheckCircle2, Loader2, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  createSupportTicketAction,
  getMySupportTicketsAction,
  submitTicketSatisfactionAction,
} from "@/actions/support";
import { getContactEmail } from "@/lib/env";
import { formatShortDate } from "@/lib/utils";
import type { SupportTicketItem } from "@/lib/types";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import { Textarea } from "./textarea";

type Props = {
  user: { id: string; email: string; name?: string | null } | null;
  tickets: SupportTicketItem[];
};

export default function SupportPageClient({ user, tickets: initialTickets }: Props) {
  const router = useRouter();
  const contactEmail = getContactEmail();
  const [email, setEmail] = useState(user?.email || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [tickets, setTickets] = useState(initialTickets);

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
    );
    setSubmitting(false);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success("Support ticket submitted");
    setTitle("");
    setDescription("");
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
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-10">
      <div className="space-y-4 rounded-xl border p-6">
        <div>
          <h1 className="text-2xl font-bold">Support</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Need help? Submit a ticket or email us at{" "}
            <a href={`mailto:${contactEmail}`} className="text-primary hover:underline">
              {contactEmail}
            </a>
            .
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <Label htmlFor="support-desc">Description</Label>
            <Textarea
              id="support-desc"
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-photo">Screenshot (optional)</Label>
            <Input
              id="support-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handlePhoto}
            />
            {photoUrl && (
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt="Attachment preview"
                  className="max-h-40 rounded border"
                />
                <button
                  type="button"
                  onClick={() => setPhotoUrl(null)}
                  className="bg-background absolute right-1 top-1 rounded-full border p-0.5"
                  aria-label="Remove attachment"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            Submit Ticket
          </Button>
        </form>
      </div>

      {tickets.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Your Tickets</h2>
          {tickets.map((t) => (
            <div key={t.id} className="space-y-2 rounded-xl border p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-muted-foreground text-xs">
                    {formatShortDate(t.createdAt)}
                  </p>
                </div>
                <span className="bg-muted rounded-full px-2.5 py-0.5 text-xs capitalize">
                  {t.status.replace("_", " ")}
                </span>
              </div>
              <p className="text-sm">{t.description}</p>
              {t.solution && (
                <p className="bg-muted/40 rounded p-2 text-xs">
                  <span className="font-semibold">Reply:</span> {t.solution}
                </p>
              )}
              {t.status === "complete" && t.satisfied === null && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">Was this helpful?</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleSatisfaction(t.id, true)}
                  >
                    <CheckCircle2 className="mr-1 size-3.5 text-emerald-500" />
                    Yes
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleSatisfaction(t.id, false)}
                  >
                    <XCircle className="text-destructive mr-1 size-3.5" />
                    No
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
