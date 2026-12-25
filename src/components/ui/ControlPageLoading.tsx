"use client";

import { Loader2 } from "lucide-react";

type Props = {
  role: "admin" | "supervisor";
};

export default function ControlPageLoading({ role }: Props) {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3 rounded-xl border p-8">
        <Loader2 className="text-foreground size-7 animate-spin" />
        <p className="text-muted-foreground text-sm font-medium">
          Loading {role === "admin" ? "Admin" : "Supervisor"} Console...
        </p>
      </div>
    </div>
  );
}
