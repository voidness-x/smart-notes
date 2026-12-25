export const DEFAULT_PRODUCTION_URL = "https://smartnotes.voidness.dev";
export const DEFAULT_CONTACT_EMAIL = "contact@voidness.dev";

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function getSiteUrl(env: Record<string, string | undefined> = process.env): string {
  if (env.NEXT_PUBLIC_APP_URL) return stripTrailingSlash(env.NEXT_PUBLIC_APP_URL);
  if (env.NEXT_PUBLIC_BASE_URL) return stripTrailingSlash(env.NEXT_PUBLIC_BASE_URL);
  if (env.VERCEL_URL) return `https://${stripTrailingSlash(env.VERCEL_URL)}`;
  if (env.NODE_ENV === "production") return DEFAULT_PRODUCTION_URL;
  return "http://localhost:3000";
}

export function getContactEmail(env: Record<string, string | undefined> = process.env): string {
  return env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;
}

export function getSupabaseConfig(
  env: Record<string, string | undefined> = process.env,
): { url: string; anonKey: string } {
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || "",
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || "",
  };
}

export function getSafeRedirectPath(raw: string | null | undefined, fallback = "/notes"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return fallback;
  }
  return raw;
}
