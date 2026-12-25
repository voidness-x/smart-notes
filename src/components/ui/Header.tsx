import Image from "next/image";
import Link from "next/link";
import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { ensureUserRecord } from "@/lib/helpers";
import { Button } from "@/components/ui/button";
import DarkModeToggle from "@/components/ui/DarkModeToggle";
import ProfileButton from "@/components/ui/ProfileButton";
import CommandPalette from "@/components/ui/CommandPalette";
import type { UserSummary } from "@/lib/types";
import { SidebarTrigger } from "./sidebar";

export default async function Header() {
  const user = await getUser();
  let userProfile: UserSummary | null = null;
  let quickNotes: Array<{ id: string; title: string | null; tags: string[] }> = [];

  if (user) {
    try {
      const [profileResult, notesResult] = await Promise.all([
        prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true, email: true, name: true, avatarUrl: true, role: true },
        }),
        prisma.note.findMany({
          where: {
            archived: false,
            OR: [
              { authorId: user.id },
              { collaborators: { some: { id: user.id } } },
            ],
          },
          orderBy: { updatedAt: "desc" },
          select: { id: true, title: true, tags: true },
          take: 50,
        }),
      ]);

      userProfile =
        profileResult ??
        (user.email ? await ensureUserRecord(user.id, user.email) : null);
      quickNotes = notesResult;
    } catch {
      userProfile = null;
      quickNotes = [];
    }
  }

  const isStaff =
    userProfile?.role === "admin" || userProfile?.role === "supervisor";

  return (
    <header className="bg-background/85 sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b px-3 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-2 sm:gap-3">
        <SidebarTrigger className="shrink-0" />
        <Link className="flex items-center gap-2" href="/">
          <Image
            src="/Smart Notes.png"
            height={32}
            width={32}
            alt="Smart Notes Logo"
            className="size-8 shrink-0 rounded-full"
            priority
          />
          <span className="hidden text-sm font-semibold tracking-tight sm:inline">
            SMART NOTES
          </span>
        </Link>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {userProfile && <CommandPalette notes={quickNotes} isStaff={isStaff} />}
        {userProfile ? (
          <ProfileButton user={userProfile} />
        ) : (
          <>
            <Button asChild size="sm" className="hidden sm:flex">
              <Link href="/sign-up">Sign Up</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/login">Login</Link>
            </Button>
          </>
        )}
        <DarkModeToggle />
      </div>
    </header>
  );
}
