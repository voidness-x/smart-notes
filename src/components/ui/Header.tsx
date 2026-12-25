import Image from "next/image";
import Link from "next/link";
import { getUser } from "@/auth/server";
import { prisma } from "@/db/prisma";
import { ensureUserRecord } from "@/lib/helpers";
import { Button } from "@/components/ui/button";
import DarkModeToggle from "@/components/ui/DarkModeToggle";
import ProfileButton from "@/components/ui/ProfileButton";
import type { UserSummary } from "@/lib/types";
import { SidebarTrigger } from "./sidebar";

export default async function Header() {
  const user = await getUser();
  let userProfile: UserSummary | null = null;

  if (user) {
    try {
      let profile = await prisma.user.findUnique({
        where: { id: user.id },
        select: { id: true, email: true, name: true, avatarUrl: true, role: true },
      });
      if (!profile && user.email) {
        profile = await ensureUserRecord(user.id, user.email);
      }
      userProfile = profile;
    } catch {
      userProfile = null;
    }
  }

  return (
    <header className="bg-popover header-shadow relative flex h-20 w-full items-center justify-between gap-2 border-b px-2 sm:h-24 sm:px-3 md:px-8">
      <SidebarTrigger className="absolute left-1 top-1 shrink-0" />

      <Link className="flex min-w-0 items-end gap-1 sm:gap-2" href="/">
        <Image
          src="/Smart Notes.png"
          height={60}
          width={60}
          alt="Smart Notes Logo"
          className="size-10 shrink-0 rounded-full sm:size-12 md:size-[60px]"
          priority
        />
        <span className="flex shrink-0 flex-col pb-1 text-lg font-semibold leading-5 sm:text-xl sm:leading-6 md:text-2xl">
          SMART <span>NOTES</span>
        </span>
      </Link>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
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
