import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import DarkModeToggle from "./DarkModeToggle";
import ProfileButton from "./ProfileButton";

type Props = {
  user: {
    id: string;
    email: string;
    name?: string | null;
    avatarUrl?: string | null;
    role?: string | null;
  };
};

function ControlHeader({ user }: Props) {
  const isSupervisor = user.role === "supervisor";
  const roleLabel = isSupervisor ? "Supervisor" : "Admin";

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-3 border-b px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Link className="flex shrink-0 items-center gap-2.5" href="/">
          <Image
            src="/Smart Notes.png"
            height={32}
            width={32}
            alt="Smart Notes"
            className="size-8 shrink-0 rounded-full border"
            priority
          />
          <span className="hidden text-sm font-semibold tracking-tight sm:inline">
            Smart Notes
          </span>
        </Link>

        <span className="bg-border hidden h-5 w-px sm:inline-block" aria-hidden="true" />

        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">Control Center</span>
          <span
            className={
              isSupervisor
                ? "bg-foreground text-background inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                : "bg-muted text-foreground inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
            }
          >
            <Shield className="size-3" />
            {roleLabel}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          href="/notes"
          className="text-muted-foreground hover:text-foreground hover:bg-muted inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span className="hidden sm:inline">Workspace</span>
        </Link>
        <ProfileButton user={user} />
        <DarkModeToggle />
      </div>
    </header>
  );
}

export default ControlHeader;
