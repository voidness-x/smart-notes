"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/auth/client";
import { passwordSchema, validateInput } from "@/lib/validation";
import { CardContent, CardFooter } from "./card";
import { Label } from "./label";
import { Input } from "./input";
import { Button } from "./button";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"checking" | "valid" | "invalid">("checking");

  useEffect(() => {
    let active = true;

    async function verifyResetSession() {
      const supabase = createClient();
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const queryParams = new URLSearchParams(window.location.search);

      const { data: existing } = await supabase.auth.getSession();
      if (existing.session) {
        window.history.replaceState(null, "", window.location.pathname);
        if (active) setStatus("valid");
        return;
      }

      const code = hashParams.get("code") || queryParams.get("code");
      const accessToken = hashParams.get("access_token") || queryParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token") || queryParams.get("refresh_token");
      const type = hashParams.get("type") || queryParams.get("type");

      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data.session) {
          window.history.replaceState(null, "", window.location.pathname);
          if (active) setStatus("valid");
          return;
        }
        const { data: otpData, error: otpErr } = await supabase.auth.verifyOtp({
          token_hash: code,
          type: "recovery",
        });
        if (!otpErr && otpData.session) {
          window.history.replaceState(null, "", window.location.pathname);
          if (active) setStatus("valid");
          return;
        }
      } else if (type === "recovery" && accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (!error && data.session) {
          window.history.replaceState(null, "", window.location.pathname);
          if (active) setStatus("valid");
          return;
        }
      }

      if (active) setStatus("invalid");
    }

    verifyResetSession();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const password = String(formData.get("password") || "");
      const confirm = String(formData.get("confirmPassword") || "");

      const validated = validateInput(passwordSchema, password);
      if (!validated.success) {
        toast.error(validated.error);
        return;
      }
      if (password !== confirm) {
        toast.error("Passwords do not match");
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: validated.data });
      if (error) {
        toast.error("Failed to update password. Please request a new link.");
        return;
      }

      await supabase.auth.signOut();
      toast.success("Password updated. Please log in.");
      router.push("/login");
    });
  };

  if (status === "checking") {
    return (
      <CardContent className="flex justify-center py-8">
        <Loader2 className="size-6 animate-spin" />
      </CardContent>
    );
  }

  if (status === "invalid") {
    return (
      <>
        <CardContent className="text-muted-foreground text-center text-sm">
          This reset link is invalid or expired. Please request a new one.
        </CardContent>
        <CardFooter className="mt-4 flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/forgot-password">Request New Link</Link>
          </Button>
          <Link href="/login" className="text-primary text-xs underline">
            Back to Login
          </Link>
        </CardFooter>
      </>
    );
  }

  return (
    <form action={handleSubmit}>
      <CardContent className="grid gap-4">
        <div className="flex flex-col space-y-1.5">
          <Label htmlFor="password">New Password</Label>
          <Input id="password" name="password" type="password" minLength={8} required disabled={isPending} />
        </div>
        <div className="flex flex-col space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm Password</Label>
          <Input id="confirmPassword" name="confirmPassword" type="password" minLength={8} required disabled={isPending} />
        </div>
      </CardContent>
      <CardFooter className="mt-4 flex flex-col gap-3">
        <Button className="w-full" disabled={isPending}>
          {isPending ? <Loader2 className="animate-spin" /> : "Reset Password"}
        </Button>
        <Link href="/login" className="text-primary text-xs underline">
          Back to Login
        </Link>
      </CardFooter>
    </form>
  );
}
