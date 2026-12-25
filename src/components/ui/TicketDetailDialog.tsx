"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ImageIcon,
  Loader2,
  RotateCcw,
  Send,
  ThumbsDown,
  ThumbsUp,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  assignTicketAction,
  reopenTicketAction,
  unassignTicketAction,
  updateTicketPriorityAction,
  updateTicketStatusAction,
} from "@/actions/support";
import type { SupportTicketItem, TicketPriority } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Label } from "./label";
import { Textarea } from "./textarea";

const STATUS_STEPS = [
  { key: "sent", label: "Sent", icon: Send },
  { key: "being_processed", label: "In Progress", icon: Clock },
  { key: "complete", label: "Complete", icon: CheckCircle2 },
] as const;

const PRIORITY_OPTIONS: { value: TicketPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export function TicketStatusProgress({ status }: { status: string }) {
  const activeIdx = STATUS_STEPS.findIndex((s) => s.key === status);
  const currentIdx = activeIdx === -1 ? 0 : activeIdx;

  return (
    <div className="flex items-center gap-2" aria-label={`Ticket status: ${status}`}>
      {STATUS_STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = idx <= currentIdx;
        return (
          <div key={step.key} className="flex flex-1 items-center gap-2 last:flex-none">
            <div className="flex items-center gap-1.5">
              <span
                className={
                  done
                    ? "bg-foreground text-background flex size-6 shrink-0 items-center justify-center rounded-full"
                    : "bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-full border"
                }
              >
                <Icon className="size-3" />
              </span>
              <span
                className={
                  done
                    ? "text-foreground text-xs font-medium whitespace-nowrap"
                    : "text-muted-foreground text-xs whitespace-nowrap"
                }
              >
                {step.label}
              </span>
            </div>
            {idx < STATUS_STEPS.length - 1 && (
              <div
                className={
                  idx < currentIdx
                    ? "bg-foreground h-px min-w-4 flex-1"
                    : "bg-border h-px min-w-4 flex-1"
                }
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

type Props = {
  ticket: SupportTicketItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function TicketDetailDialog({
  ticket,
  open,
  onOpenChange,
}: Props) {
  const router = useRouter();
  const [solutionDraft, setSolutionDraft] = useState("");
  const [draftTicketId, setDraftTicketId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!ticket) return null;

  const currentSolution =
    draftTicketId === ticket.id ? solutionDraft : (ticket.solution ?? "");

  const handleSolutionChange = (value: string) => {
    setDraftTicketId(ticket.id);
    setSolutionDraft(value);
  };

  const runAction = async (
    key: string,
    fn: () => Promise<{ errorMessage: string | null }>,
    successText: string,
    closeAfter = false,
  ) => {
    setBusyAction(key);
    const res = await fn();
    setBusyAction(null);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success(successText);
    if (closeAfter) {
      onOpenChange(false);
    }
    router.refresh();
  };

  const handlePriorityChange = (nextPriority: TicketPriority) => {
    void runAction(
      "priority",
      () => updateTicketPriorityAction(ticket.id, nextPriority),
      `Priority set to ${nextPriority}`,
    );
  };

  const isComplete = ticket.status === "complete";
  const isClaimed = Boolean(ticket.handledById);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-muted text-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize">
                {ticket.category}
              </span>
              <span
                className={
                  ticket.priority === "urgent"
                    ? "bg-foreground text-background rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize"
                    : "text-muted-foreground rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize"
                }
              >
                {ticket.priority} priority
              </span>
              {ticket.satisfied !== null && (
                <span className="text-foreground inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                  {ticket.satisfied ? (
                    <>
                      <ThumbsUp className="size-3" /> Satisfied
                    </>
                  ) : (
                    <>
                      <ThumbsDown className="size-3" /> Not satisfied
                    </>
                  )}
                </span>
              )}
            </div>
            <DialogTitle className="text-lg font-semibold leading-snug">
              {ticket.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Submitted by{" "}
              <span className="text-foreground font-medium">
                {ticket.user?.name || ticket.email}
              </span>{" "}
              ({ticket.email}) · {formatShortDate(ticket.createdAt)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            <div className="bg-muted/30 rounded-lg border p-3.5">
              <TicketStatusProgress status={ticket.status} />
            </div>

            <div className="space-y-1.5">
              <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                Description
              </p>
              <p className="bg-muted/20 whitespace-pre-wrap rounded-lg border p-3.5 text-sm leading-relaxed">
                {ticket.description}
              </p>
            </div>

            {ticket.photoUrl && (
              <div className="space-y-1.5">
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
                  <ImageIcon className="size-3.5" /> Attached Screenshot
                </p>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="hover:border-foreground/50 group relative overflow-hidden rounded-lg border transition-colors"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ticket.photoUrl}
                    alt="Ticket attachment"
                    className="max-h-56 w-auto object-contain"
                  />
                  <span className="bg-background/90 text-foreground absolute bottom-2 right-2 rounded border px-2 py-0.5 text-[11px] font-medium opacity-90 transition-opacity group-hover:opacity-100">
                    Click to enlarge
                  </span>
                </button>
              </div>
            )}

            <div className="grid gap-4 rounded-lg border p-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ticket-priority-select" className="text-xs">
                  Priority
                </Label>
                <select
                  id="ticket-priority-select"
                  value={ticket.priority}
                  disabled={busyAction === "priority"}
                  onChange={(e) =>
                    handlePriorityChange(e.target.value as TicketPriority)
                  }
                  className="border-input bg-background text-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <p className="text-muted-foreground text-xs font-medium">
                  Assigned Handler
                </p>
                <div className="flex h-9 items-center justify-between gap-2 rounded-md border px-3 text-sm">
                  <span className="truncate">
                    {ticket.handledBy?.name ||
                      ticket.handledBy?.email ||
                      "Unassigned"}
                  </span>
                  {!isComplete &&
                    (isClaimed ? (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void runAction(
                            "unassign",
                            () => unassignTicketAction(ticket.id),
                            "Ticket unassigned",
                          )
                        }
                        className="text-muted-foreground hover:text-foreground inline-flex shrink-0 items-center gap-1 text-xs font-medium"
                      >
                        <UserMinus className="size-3.5" /> Release
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void runAction(
                            "assign",
                            () => assignTicketAction(ticket.id),
                            "Ticket claimed",
                          )
                        }
                        className="text-foreground inline-flex shrink-0 items-center gap-1 text-xs font-medium hover:underline"
                      >
                        <UserPlus className="size-3.5" /> Claim
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ticket-solution-textarea" className="text-xs">
                {isComplete ? "Resolution / Staff Reply (editable)" : "Resolution / Staff Reply"}
              </Label>
              <Textarea
                id="ticket-solution-textarea"
                rows={4}
                value={currentSolution}
                onChange={(e) => handleSolutionChange(e.target.value)}
                placeholder="Write a clear explanation or solution for the user..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
              <div className="flex flex-wrap gap-2">
                {isComplete ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void runAction(
                        "reopen",
                        () => reopenTicketAction(ticket.id),
                        "Ticket reopened",
                      )
                    }
                  >
                    {busyAction === "reopen" ? (
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="mr-1.5 size-3.5" />
                    )}
                    Reopen
                  </Button>
                ) : (
                  !isClaimed && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void runAction(
                          "assign",
                          () => assignTicketAction(ticket.id),
                          "Ticket claimed",
                        )
                      }
                    >
                      {busyAction === "assign" ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="mr-1.5 size-3.5" />
                      )}
                      Claim Ticket
                    </Button>
                  )
                )}
              </div>

              <div className="flex gap-2">
                {isComplete ? (
                  <Button
                    size="sm"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void runAction(
                        "save-solution",
                        () =>
                          updateTicketStatusAction(
                            ticket.id,
                            "complete",
                            currentSolution,
                          ),
                        "Solution updated",
                        true,
                      )
                    }
                  >
                    {busyAction === "save-solution" && (
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                    )}
                    Save Solution
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void runAction(
                        "resolve",
                        () =>
                          updateTicketStatusAction(
                            ticket.id,
                            "complete",
                            currentSolution,
                          ),
                        "Ticket marked complete",
                        true,
                      )
                    }
                  >
                    {busyAction === "resolve" && (
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                    )}
                    Mark Complete
                  </Button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {lightboxOpen && ticket.photoUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged ticket screenshot"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
            aria-label="Close lightbox"
          >
            <X className="size-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ticket.photoUrl}
            alt="Enlarged ticket screenshot"
            className="max-h-[90vh] max-w-[90vw] rounded-lg border border-white/10 object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
