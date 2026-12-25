"use client";

import Image from "next/image";
import Link from "next/link";
import { Github, HelpCircle, Mail, Star } from "lucide-react";
import { getContactEmail } from "@/lib/env";

export default function Footer() {
  const contactEmail = getContactEmail();

  return (
    <footer className="bg-background border-t py-14">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src="/Smart Notes.png"
                height={32}
                width={32}
                alt="Smart Notes"
                className="size-8 rounded-full"
              />
              <span className="text-sm font-semibold tracking-tight">SMART NOTES</span>
            </Link>
            <p className="text-muted-foreground max-w-xs text-sm leading-relaxed">
              A monochrome AI workspace for notes, notebooks, and real-time
              collaboration.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-mono text-xs font-medium uppercase tracking-widest">
              Links
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/notes"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Open Workspace
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 transition-colors"
                >
                  <HelpCircle className="size-3.5" />
                  Support
                </Link>
              </li>
              <li>
                <Link
                  href="/reviews"
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 transition-colors"
                >
                  <Star className="size-3.5" />
                  Reviews
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-mono text-xs font-medium uppercase tracking-widest">
              Connect
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="size-3.5" />
                  {contactEmail}
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/voidness-x/smart-notes"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 transition-colors"
                >
                  <Github className="size-3.5" />
                  voidness-x/smart-notes
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="text-muted-foreground mt-12 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} Smart Notes. Crafted by Ella - T × Antigravity.</p>
          <p className="font-mono">smartnotes.voidness.dev</p>
        </div>
      </div>
    </footer>
  );
}
