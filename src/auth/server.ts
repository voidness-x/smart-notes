import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { getSupabaseConfig } from "@/lib/env";

export async function createClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseConfig();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — proxy handles session refresh
        }
      },
    },
  });
}

export const getUser = cache(async () => {
  try {
    const { url, anonKey } = getSupabaseConfig();
    if (!url || !anonKey) return null;

    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-"));
    if (!hasAuthCookie) return null;

    const { auth } = await createClient();
    const { data, error } = await auth.getUser();
    if (error) return null;
    return data.user;
  } catch {
    return null;
  }
});
