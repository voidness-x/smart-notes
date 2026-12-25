"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { logOutAction } from "@/actions/users";
import { toast } from "sonner";

export default function LogoutPage() {
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    logOutAction().then((result) => {
      if (!active) return;
      if (result.errorMessage) {
        setError(true);
        toast.error("Logout failed", { description: result.errorMessage });
        router.push("/");
      } else {
        toast.success("Logged out");
        router.push("/");
        router.refresh();
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3">
      <Loader2 className="text-primary size-8 animate-spin" />
      <p className="text-muted-foreground text-sm">
        {error ? "Redirecting..." : "Logging you out..."}
      </p>
    </div>
  );
}
