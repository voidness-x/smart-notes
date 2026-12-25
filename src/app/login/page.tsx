import Image from "next/image";
import Link from "next/link";
import AuthForm from "@/components/ui/AuthForm";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="bg-grid-monochrome flex min-h-screen flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="flex items-center justify-center gap-2.5">
          <Image src="/Smart Notes.png" alt="Smart Notes" width={36} height={36} className="size-9 rounded-full" priority />
          <span className="text-base font-semibold tracking-tight">SMART NOTES</span>
        </Link>
        <Card className="w-full shadow-sm">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl font-semibold tracking-tight">Welcome back</CardTitle>
            <CardDescription>Sign in to continue to your monochrome workspace.</CardDescription>
          </CardHeader>
          <AuthForm type="login" />
        </Card>
      </div>
    </div>
  );
}
