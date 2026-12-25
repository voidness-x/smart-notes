import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/reviews", "/support"],
      disallow: ["/notes", "/control", "/auth/", "/blocked"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
