"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/auth/client";
import { getSiteUrl } from "@/lib/env";
import { emailSchema, validateInput } from "@/lib/validation";
import { CardContent, CardFooter } from "./card";
import { Label } from "./label";
import { Input } from "./input";
import { Button } from "./button";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const email = String(formData.get("email") || "");
      const validated = validateInput(emailSchema, email);
      if (!validated.success) {
        toast.error(validated.error);
        return;
      }

      const supabase = createClient();
      const baseUrl =
        typeof window !== "undefined" ? window.location.origin : getSiteUrl();

      await supabase.auth.resetPasswordForEmail(validated.data, {
        redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
      });

      toast.success("If an account exists, a reset link has been sent.");
      router.push("/login");
    });
  };

  return (
    <form action={handleSubmit}>
      <CardContent className="grid w-full items-center gap-4">
        <div className="flex flex-col space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" placeholder="you@example.com" required disabled={isPending} />
          <p className="text-muted-foreground text-xs">
            We will send you a link to reset your password.
          </p>
        </div>
      </CardContent>
      <CardFooter className="mt-4 flex flex-col gap-4">
        <Button className="w-full" disabled={isPending}>
          {isPending ? <Loader2 className="animate-spin" /> : "Send Reset Link"}
        </Button>
        <Link href="/login" className="text-primary text-xs underline">
          Back to Login
        </Link>
      </CardFooter>
    </form>
  );
}
