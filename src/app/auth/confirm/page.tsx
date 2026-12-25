"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { createClient } from "@/auth/client";
import { syncAuthenticatedUserAction } from "@/actions/users";
import { Button } from "@/components/ui/button";

function ConfirmEmailContent() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function confirm() {
      const supabase = createClient();
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const queryParams = new URLSearchParams(window.location.search);

      const code = hashParams.get("code") || queryParams.get("code");
      const accessToken = hashParams.get("access_token") || queryParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token") || queryParams.get("refresh_token");
      const type = hashParams.get("type") || queryParams.get("type");
      const errorDesc = hashParams.get("error_description") || queryParams.get("error_description");

      const finishSuccess = async () => {
        try {
          await syncAuthenticatedUserAction();
        } catch {
          // Non-blocking sync
        }
        window.history.replaceState(null, "", "/auth/confirm");
        if (active) {
          setStatus("success");
          setTimeout(() => router.push("/notes"), 1200);
        }
      };

      const { data: existing } = await supabase.auth.getSession();
      if (existing.session?.user) {
        await finishSuccess();
        return;
      }

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data.session) {
          await finishSuccess();
          return;
        }
      } else if (type === "signup" && accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!error && data.session) {
          await finishSuccess();
          return;
        }
      }

      if (active) {
        setErrorMessage(
          errorDesc ||
            "This confirmation link may be expired or already used. Please try logging in.",
        );
        setStatus("error");
      }
    }

    confirm();
    return () => {
      active = false;
    };
  }, [router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <Loader2 className="text-primary size-10 animate-spin" />
        <h1 className="text-2xl font-semibold">Confirming your email...</h1>
        <p className="text-muted-foreground text-sm">Please wait while we verify your address.</p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <CheckCircle2 className="size-12 text-emerald-500" />
        <h1 className="text-2xl font-bold">Email Confirmed!</h1>
        <p className="text-muted-foreground text-sm">Redirecting you to your notes...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <AlertTriangle className="size-12 text-amber-500" />
      <div className="max-w-md space-y-2">
        <h1 className="text-2xl font-bold">Link Expired or Invalid</h1>
        <p className="text-muted-foreground text-sm">{errorMessage}</p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/login">Try Logging In</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/sign-up">Sign Up Again</Link>
        </Button>
      </div>
    </div>
  );
}

export default function ConfirmEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="text-primary size-10 animate-spin" />
        </div>
      }
    >
      <ConfirmEmailContent />
    </Suspense>
  );
}
