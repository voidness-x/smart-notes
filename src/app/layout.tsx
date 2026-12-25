import type { Metadata } from "next";
import "@/styles/globals.css";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Toaster } from "sonner";
import { getSiteUrl } from "@/lib/env";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Smart Notes",
    template: "%s | Smart Notes",
  },
  description:
    "Capture, organize, collaborate, and ask AI about your notes — fast, secure, and built for focus.",
  openGraph: {
    title: "Smart Notes",
    description:
      "AI-powered note-taking with notebooks, real-time collaboration, and PDF/Markdown export.",
    url: siteUrl,
    siteName: "Smart Notes",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Smart Notes",
    description:
      "AI-powered note-taking with notebooks, real-time collaboration, and PDF/Markdown export.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <main className="flex flex-1 flex-col">{children}</main>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
