"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { Camera, Check, Copy, Loader2, LogOut, Mail, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  deleteAccountAction,
  logOutAction,
  updateAvatarAction,
  updateUserNameAction,
} from "@/actions/users";
import {
  acceptInviteAction,
  getPendingInvitesAction,
  rejectInviteAction,
} from "@/actions/collaboration";
import { generateRandomName } from "@/lib/randomName";
import type { UserSummary } from "@/lib/types";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog";

type Invite = {
  id: string;
  noteId: string;
  sender: { id: string; email: string; name?: string | null };
  note: { id: string; title: string | null };
};

type Props = {
  user: UserSummary;
  onClose: () => void;
};

export default function ProfileDialog({ user, onClose }: Props) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || null);
  const [name, setName] = useState(user.name || "");
  const [uploading, setUploading] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [processingInvite, setProcessingInvite] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let active = true;
    getPendingInvitesAction().then((res) => {
      if (!active) return;
      if (!res.errorMessage) setInvites(res.invites);
      setLoadingInvites(false);
    });
    return () => {
      active = false;
      clearTimeout(nameTimeoutRef.current);
    };
  }, []);

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) {
      toast.error("Only PNG, JPEG, WebP, or GIF avatars are allowed");
      return;
    }

    setUploading(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.3,
        maxWidthOrHeight: 512,
        useWebWorker: true,
      });
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Read failed"));
        reader.readAsDataURL(compressed);
      });
      const res = await updateAvatarAction(dataUrl);
      if (res.errorMessage) {
        toast.error(res.errorMessage);
      } else {
        setAvatarUrl(dataUrl);
        toast.success("Avatar updated");
        router.refresh();
      }
    } catch {
      toast.error("Failed to upload avatar");
    } finally {
      setUploading(false);
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setSavingName(true);
    clearTimeout(nameTimeoutRef.current);
    nameTimeoutRef.current = setTimeout(async () => {
      const res = await updateUserNameAction(value);
      setSavingName(false);
      if (res.errorMessage) toast.error(res.errorMessage);
      else router.refresh();
    }, 600);
  };

  const handleInvite = async (inviteId: string, accept: boolean, noteId: string) => {
    setProcessingInvite(inviteId);
    const res = accept
      ? await acceptInviteAction(inviteId)
      : await rejectInviteAction(inviteId);
    setProcessingInvite(null);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    setInvites((prev) => prev.filter((i) => i.id !== inviteId));
    toast.success(accept ? "Invite accepted" : "Invite rejected");
    if (accept) {
      router.push(`/notes?noteId=${noteId}`);
      router.refresh();
    }
  };

  const handleCopyId = async () => {
    await navigator.clipboard.writeText(user.id);
    toast.success("User ID copied");
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logOutAction();
    onClose();
    router.push("/");
    router.refresh();
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error("Enter your password to confirm");
      return;
    }
    setDeleting(true);
    const res = await deleteAccountAction(deletePassword);
    setDeleting(false);
    if (res.errorMessage) {
      toast.error(res.errorMessage);
      return;
    }
    toast.success("Account deleted");
    onClose();
    router.push("/");
    router.refresh();
  };

  const initials = (user.name || user.email).slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="relative">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt="Avatar"
              className="size-16 rounded-full border object-cover"
            />
          ) : (
            <div className="bg-primary/10 text-primary flex size-16 items-center justify-center rounded-full text-lg font-semibold">
              {initials}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleAvatarFile}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="bg-background hover:bg-muted absolute -bottom-1 -right-1 rounded-full border p-1.5"
            aria-label="Upload avatar"
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Camera className="size-3.5" />
            )}
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate font-medium">{user.name || user.email}</p>
          <p className="text-muted-foreground truncate text-xs">{user.email}</p>
          <button
            type="button"
            onClick={() => void handleCopyId()}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-[11px]"
          >
            <Copy className="size-3" />
            Copy User ID
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="profile-name">Display Name</Label>
          <button
            type="button"
            onClick={() => handleNameChange(generateRandomName())}
            className="text-primary text-xs hover:underline"
          >
            Randomize
          </button>
        </div>
        <Input
          id="profile-name"
          value={name}
          onChange={(e) => handleNameChange(e.target.value)}
          placeholder="Your name"
          maxLength={100}
        />
        {savingName && <p className="text-muted-foreground text-xs">Saving...</p>}
      </div>

      <div className="space-y-2 border-t pt-4">
        <h3 className="flex items-center gap-1.5 text-sm font-medium">
          <Mail className="size-4" />
          Pending Invites
        </h3>
        {loadingInvites ? (
          <Loader2 className="size-4 animate-spin" />
        ) : invites.length === 0 ? (
          <p className="text-muted-foreground text-xs">No pending collaboration invites.</p>
        ) : (
          <div className="space-y-2">
            {invites.map((invite) => (
              <div
                key={invite.id}
                className="flex items-center justify-between gap-2 rounded-md border p-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{invite.note.title || "Untitled"}</p>
                  <p className="text-muted-foreground truncate">
                    From {invite.sender.name || invite.sender.email}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="outline"
                    className="size-7"
                    disabled={processingInvite === invite.id}
                    onClick={() => void handleInvite(invite.id, true, invite.noteId)}
                    aria-label="Accept invite"
                  >
                    <Check className="size-3.5 text-emerald-500" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    className="size-7"
                    disabled={processingInvite === invite.id}
                    onClick={() => void handleInvite(invite.id, false, invite.noteId)}
                    aria-label="Reject invite"
                  >
                    <X className="text-destructive size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t pt-4">
        <Button variant="outline" onClick={() => void handleLogout()} disabled={loggingOut}>
          {loggingOut ? <Loader2 className="mr-2 size-4 animate-spin" /> : <LogOut className="mr-2 size-4" />}
          Log Out
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <Trash2 className="mr-1.5 size-4" />
              Delete Account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account permanently?</AlertDialogTitle>
              <AlertDialogDescription>
                All of your notes, notebooks, and reviews will be deleted. Enter your password to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Current password"
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => void handleDeleteAccount()} disabled={deleting}>
                {deleting ? <Loader2 className="size-4 animate-spin" /> : "Confirm Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
