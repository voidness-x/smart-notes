"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  loginAction,
  resendConfirmationEmailAction,
  signUpAction,
} from "@/actions/users";
import { CardContent, CardFooter } from "./card";
import { Label } from "./label";
import { Input } from "./input";
import { Button } from "./button";

type Props = {
  type: "login" | "signUp";
};

export default function AuthForm({ type }: Props) {
  const isLogin = type === "login";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [emailForResend, setEmailForResend] = useState("");
  const [showResend, setShowResend] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") || "");
    const password = String(formData.get("password") || "");
    setEmailForResend(email);

    startTransition(async () => {
      if (isLogin) {
        const result = await loginAction(email, password);
        if (result.errorMessage) {
          setShowResend(result.errorMessage.toLowerCase().includes("confirm"));
          toast.error("Login Failed", { description: result.errorMessage });
          return;
        }
        toast.success("Logged in");
        router.replace("/notes");
        router.refresh();
        return;
      }

      const result = await signUpAction(email, password);
      if (result.errorMessage) {
        toast.error("Sign Up Failed", { description: result.errorMessage });
        return;
      }
      const confirmed = "emailConfirmed" in result && result.emailConfirmed === true;
      setShowResend(!confirmed);
      toast.success("Account Created", {
        description: confirmed
          ? "You can log in now."
          : "Check your email to confirm your account before logging in.",
      });
      router.push("/login");
    });
  };

  const handleResend = () => {
    if (!emailForResend) return;
    startTransition(async () => {
      const result = await resendConfirmationEmailAction(emailForResend);
      if (result.errorMessage) {
        toast.error("Error", { description: result.errorMessage });
      } else {
        toast.success("Confirmation email sent");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <CardContent className="grid w-full items-center gap-4">
        <div className="flex flex-col space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" placeholder="you@example.com" required disabled={isPending} />
        </div>
        <div className="flex flex-col space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" placeholder="••••••••" minLength={8} required disabled={isPending} />
        </div>
      </CardContent>
      <CardFooter className="mt-4 flex flex-col gap-4">
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? <Loader2 className="animate-spin" /> : isLogin ? "Login" : "Sign Up"}
        </Button>
        <div className="flex flex-col items-center gap-2 text-xs">
          {isLogin && (
            <Link href="/forgot-password" className="text-primary underline">
              Forgot password?
            </Link>
          )}
          {showResend && emailForResend && (
            <button
              type="button"
              onClick={handleResend}
              disabled={isPending}
              className="text-primary underline"
            >
              Resend confirmation email
            </button>
          )}
          <p className="text-muted-foreground">
            {isLogin ? "Don't have an account yet?" : "Already have an account?"}{" "}
            <Link href={isLogin ? "/sign-up" : "/login"} className="text-primary underline">
              {isLogin ? "Sign Up" : "Login"}
            </Link>
          </p>
        </div>
      </CardFooter>
    </form>
  );
}
