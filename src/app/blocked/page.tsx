import Image from "next/image";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getContactEmail } from "@/lib/env";

export default function BlockedPage() {
  const contactEmail = getContactEmail();

  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="bg-card w-full max-w-md space-y-6 rounded-2xl border p-8 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border">
          <ShieldAlert className="text-foreground size-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Account Blocked</h1>
          <p className="text-muted-foreground text-sm">
            Your account has been suspended from accessing Smart Notes.
          </p>
        </div>

        <p className="text-muted-foreground text-xs leading-relaxed">
          If you believe this is a mistake, contact support at{" "}
          <a
            href={`mailto:${contactEmail}`}
            className="text-foreground font-medium underline underline-offset-4"
          >
            {contactEmail}
          </a>
          .
        </p>

        <div className="flex flex-col gap-2 pt-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/login">Back to Login</Link>
          </Button>
        </div>

        <Link
          href="/"
          className="text-muted-foreground hover:text-foreground inline-flex items-center justify-center gap-2 pt-4 text-xs transition-colors"
        >
          <Image
            src="/Smart Notes.png"
            height={24}
            width={24}
            alt="Smart Notes"
            className="size-6 rounded-full"
          />
          <span className="font-semibold tracking-tight">SMART NOTES</span>
        </Link>
      </div>
    </div>
  );
}
