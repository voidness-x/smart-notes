import { NextResponse } from "next/server";
import { createClient } from "@/auth/server";
import { ensureUserRecord } from "@/lib/helpers";
import { getSafeRedirectPath } from "@/lib/env";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = getSafeRedirectPath(searchParams.get("next"), "/notes");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user?.email) {
      try {
        await ensureUserRecord(data.user.id, data.user.email);
      } catch {
        // Non-blocking DB sync during callback
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
