import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "./button";
import DarkModeToggle from "./DarkModeToggle";

type Props = {
  backHref?: string;
  backLabel?: string;
};

export default function PageHeader({
  backHref = "/notes",
  backLabel = "Back to Notes",
}: Props) {
  return (
    <header className="bg-background/85 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/Smart Notes.png"
            height={32}
            width={32}
            alt="Smart Notes"
            className="size-8 rounded-full"
            priority
          />
          <span className="text-sm font-semibold tracking-tight">SMART NOTES</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link href={backHref}>
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          </Button>
          <DarkModeToggle />
        </div>
      </div>
    </header>
  );
}
