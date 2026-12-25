import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "./button";

export default function ReviewButton() {
  return (
    <Button
      asChild
      variant="ghost"
      className="text-muted-foreground hover:bg-accent hover:text-foreground w-full justify-start gap-2 text-sm transition-colors"
    >
      <Link href="/reviews">
        <Star className="size-4" />
        Reviews
      </Link>
    </Button>
  );
}
