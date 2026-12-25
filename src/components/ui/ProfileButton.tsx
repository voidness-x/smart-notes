"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import { getPendingInvitesAction } from "@/actions/collaboration";
import { updateUserActivityAction } from "@/actions/users";
import type { UserSummary } from "@/lib/types";
import { Button } from "./button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./dialog";
import ProfileDialog from "./ProfileDialog";

const HEARTBEAT_KEY = "sn_last_activity_ping";
const HEARTBEAT_INTERVAL_MS = 10 * 60 * 1000;

export default function ProfileButton({ user }: { user: UserSummary | null }) {
  const [open, setOpen] = useState(false);
  const [pendingInvitesCount, setPendingInvitesCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;

    getPendingInvitesAction().then((res) => {
      if (active && !res.errorMessage) {
        setPendingInvitesCount(res.invites.length);
      }
    });

    try {
      const lastPing = Number(sessionStorage.getItem(HEARTBEAT_KEY) || "0");
      if (Date.now() - lastPing > HEARTBEAT_INTERVAL_MS) {
        sessionStorage.setItem(HEARTBEAT_KEY, String(Date.now()));
        void updateUserActivityAction();
      }
    } catch {
      // Ignore sessionStorage restrictions
    }

    return () => {
      active = false;
    };
  }, [user, open]);

  if (!user) return null;

  const initials = (user.name || user.email.split("@")[0]).slice(0, 2).toUpperCase();
  const displayName = user.name || user.email.split("@")[0];
  const isStaff = user.role === "supervisor" || user.role === "admin";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="flex items-center gap-2">
        {isStaff && (
          <Button asChild variant="outline" size="sm" className="hidden h-7 gap-1 px-2.5 text-xs sm:inline-flex">
            <Link href="/control">
              <Shield className="size-3" />
              <span className="capitalize">{user.role}</span>
            </Link>
          </Button>
        )}

        <div className="relative">
          <Button
            variant="ghost"
            className="h-9 gap-2 rounded-full px-1.5 pr-2.5"
            onClick={() => setOpen(true)}
            aria-label="Open profile"
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={displayName}
                className="size-7 rounded-full border object-cover"
              />
            ) : (
              <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-full text-xs font-semibold">
                {initials}
              </span>
            )}
            <span className="hidden max-w-[100px] truncate text-xs font-medium sm:inline">
              {displayName}
            </span>
          </Button>

          {pendingInvitesCount > 0 && (
            <span
              className="bg-foreground text-background absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full font-mono text-[10px] font-bold"
              title={`${pendingInvitesCount} pending invite(s)`}
            >
              {pendingInvitesCount > 9 ? "9+" : pendingInvitesCount}
            </span>
          )}
        </div>
      </div>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Profile</DialogTitle>
        </DialogHeader>
        <ProfileDialog user={user} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
