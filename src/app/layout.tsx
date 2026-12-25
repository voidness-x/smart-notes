import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/styles/globals.css";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { Toaster } from "sonner";
import { getSiteUrl } from "@/lib/env";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Smart Notes",
    template: "%s | Smart Notes",
  },
  description:
    "Capture, organize, collaborate, and ask AI about your notes — fast, monochrome, and built for focus.",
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
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
