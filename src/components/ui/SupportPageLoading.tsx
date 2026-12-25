"use client";

import { Loader2 } from "lucide-react";

export default function SupportPageLoading() {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3 rounded-xl border p-8">
        <Loader2 className="text-foreground size-7 animate-spin" />
        <p className="text-muted-foreground text-sm font-medium">
          Loading Support Portal...
        </p>
      </div>
    </div>
  );
}
