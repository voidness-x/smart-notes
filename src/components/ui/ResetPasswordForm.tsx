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
    const supabase = createClient();
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) {
        setStatus("valid");
      }
    });

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setStatus((prev) => (prev === "valid" || data.user ? "valid" : "invalid"));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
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
