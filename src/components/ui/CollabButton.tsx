"use client";

import { useState } from "react";
import { Check, Copy, Loader2, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import {
  createInviteLinkAction,
  getNoteCollaboratorsAction,
  removeCollaboratorAction,
  sendInviteByUserIdAction,
  toggleCollaborationAction,
} from "@/actions/collaboration";
import useNote from "@/hooks/useNote";
import type { UserSummary } from "@/lib/types";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Input } from "./input";
import { Label } from "./label";

type Props = {
  noteId: string;
  isCollaborative: boolean;
};

export default function CollabButton({ noteId, isCollaborative }: Props) {
  const { updateNoteLocal } = useNote();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [userIdInput, setUserIdInput] = useState("");
  const [tab, setTab] = useState<"link" | "userId">("link");
  const [collaborators, setCollaborators] = useState<UserSummary[]>([]);
  const [loadingCollabs, setLoadingCollabs] = useState(false);

  const loadCollaborators = async () => {
    setLoadingCollabs(true);
    const res = await getNoteCollaboratorsAction(noteId);
    setLoadingCollabs(false);
    if (!res.errorMessage) setCollaborators(res.collaborators);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) void loadCollaborators();
  };

  const handleToggle = async () => {
    setBusy(true);
    const res = await toggleCollaborationAction(noteId, !isCollaborative);
    setBusy(false);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success(isCollaborative ? "Collaboration disabled" : "Collaboration enabled");
    updateNoteLocal(noteId, { isCollaborative: !isCollaborative });
    if (isCollaborative) setCollaborators([]);
  };

  const handleCreateLink = async () => {
    setBusy(true);
    const res = await createInviteLinkAction(noteId);
    setBusy(false);
    if (res.errorMessage || !("inviteLink" in res) || !res.inviteLink) {
      toast.error(res.errorMessage || "Failed to create invite link");
      return;
    }
    setInviteLink(res.inviteLink);
    toast.success("Invite link created");
  };

  const handleSendInvite = async () => {
    if (!userIdInput.trim()) return;
    setBusy(true);
    const res = await sendInviteByUserIdAction(noteId, userIdInput.trim());
    setBusy(false);
    if (res.errorMessage) toast.error(res.errorMessage);
    else {
      setUserIdInput("");
      toast.success("Invite sent");
    }
  };

  const handleRemoveCollaborator = async (collaboratorId: string) => {
    setBusy(true);
    const res = await removeCollaboratorAction(noteId, collaboratorId);
    setBusy(false);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    setCollaborators((prev) => prev.filter((c) => c.id !== collaboratorId));
    toast.success("Collaborator removed");
  };

  const handleCopy = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant={isCollaborative ? "default" : "outline"} size="sm" className="gap-1.5">
          <Users className="size-3.5" />
          <span className="hidden sm:inline">Share</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Collaboration</DialogTitle>
          <DialogDescription>
            Share this note for real-time collaborative editing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Collaborative mode</p>
              <p className="text-muted-foreground text-xs">
                {isCollaborative ? "Enabled for invited collaborators" : "Private to you"}
              </p>
            </div>
            <Button
              size="sm"
              variant={isCollaborative ? "outline" : "default"}
              disabled={busy}
              onClick={() => void handleToggle()}
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : isCollaborative ? "Disable" : "Enable"}
            </Button>
          </div>

          {isCollaborative && (
            <>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1 rounded-lg border p-1">
                  <Button
                    size="sm"
                    variant={tab === "link" ? "secondary" : "ghost"}
                    className="h-7 text-xs"
                    onClick={() => setTab("link")}
                  >
                    Invite Link
                  </Button>
                  <Button
                    size="sm"
                    variant={tab === "userId" ? "secondary" : "ghost"}
                    className="h-7 text-xs"
                    onClick={() => setTab("userId")}
                  >
                    By User ID
                  </Button>
                </div>

                {tab === "link" ? (
                  <div className="space-y-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={busy}
                      onClick={() => void handleCreateLink()}
                    >
                      Generate 7-Day Invite Link
                    </Button>
                    {inviteLink && (
                      <div className="flex gap-2">
                        <Input readOnly value={inviteLink} className="font-mono text-xs" />
                        <Button size="icon" variant="outline" onClick={() => void handleCopy()} aria-label="Copy link">
                          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="collab-user-id" className="text-xs">
                      Collaborator User ID
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="collab-user-id"
                        value={userIdInput}
                        onChange={(e) => setUserIdInput(e.target.value)}
                        placeholder="UUID..."
                        className="font-mono text-xs"
                      />
                      <Button size="sm" disabled={busy || !userIdInput.trim()} onClick={() => void handleSendInvite()}>
                        Send
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t pt-4">
                <p className="text-xs font-medium">
                  Active Collaborators ({collaborators.length})
                </p>
                {loadingCollabs ? (
                  <Loader2 className="text-muted-foreground size-4 animate-spin" />
                ) : collaborators.length === 0 ? (
                  <p className="text-muted-foreground text-xs">No collaborators yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {collaborators.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{c.name || c.email}</p>
                          <p className="text-muted-foreground truncate text-[11px]">{c.email}</p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-muted-foreground hover:text-destructive size-7"
                          disabled={busy}
                          onClick={() => void handleRemoveCollaborator(c.id)}
                          aria-label={`Remove ${c.email}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
