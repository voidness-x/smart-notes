import Link from "next/link";
import { HelpCircle } from "lucide-react";
import { Button } from "./button";

export default function SupportButton() {
  return (
    <Button
      asChild
      variant="ghost"
      className="text-muted-foreground hover:bg-accent hover:text-foreground w-full justify-start gap-2 text-sm transition-colors"
    >
      <Link href="/support">
        <HelpCircle className="size-4" />
        Support
      </Link>
    </Button>
  );
}
