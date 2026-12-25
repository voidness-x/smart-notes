import { describe, expect, it } from "vitest";
import {
  getContactEmail,
  getSafeRedirectPath,
  getSiteUrl,
  getSupabaseConfig,
} from "@/lib/env";

describe("env and subdomain helpers", () => {
  it("normalizes NEXT_PUBLIC_APP_URL without trailing slash", () => {
    expect(
      getSiteUrl({ NEXT_PUBLIC_APP_URL: "https://smartnotes.voidness.dev///" }),
    ).toBe("https://smartnotes.voidness.dev");
  });

  it("falls back to VERCEL_URL for preview deployments", () => {
    expect(getSiteUrl({ VERCEL_URL: "smart-notes-abc.vercel.app" })).toBe(
      "https://smart-notes-abc.vercel.app",
    );
  });

  it("defaults to smartnotes.voidness.dev in production and localhost in dev", () => {
    expect(getSiteUrl({ NODE_ENV: "production" })).toBe(
      "https://smartnotes.voidness.dev",
    );
    expect(getSiteUrl({ NODE_ENV: "development" })).toBe("http://localhost:3000");
  });

  it("prevents open redirects in auth callback paths", () => {
    expect(getSafeRedirectPath("/notes?noteId=123")).toBe("/notes?noteId=123");
    expect(getSafeRedirectPath("https://evil.example")).toBe("/notes");
    expect(getSafeRedirectPath("//evil.example")).toBe("/notes");
    expect(getSafeRedirectPath("/\\evil")).toBe("/notes");
    expect(getSafeRedirectPath(null)).toBe("/notes");
  });

  it("reads Supabase config with unprefixed server fallback", () => {
    expect(
      getSupabaseConfig({
        SUPABASE_URL: "https://proj.supabase.co",
        SUPABASE_ANON_KEY: "anon",
      }),
    ).toEqual({ url: "https://proj.supabase.co", anonKey: "anon" });
  });

  it("reads contact email with default", () => {
    expect(getContactEmail({})).toBe("contact@voidness.dev");
    expect(getContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "hi@voidness.dev" })).toBe(
      "hi@voidness.dev",
    );
  });
});
