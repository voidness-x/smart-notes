"use client";

import Image from "next/image";
import Link from "next/link";
import { HelpCircle, Star, Mail } from "lucide-react";
import { Button } from "./ui/button";
import { getContactEmail } from "@/lib/env";

export default function Footer() {
  const contactEmail = getContactEmail();

  return (
    <footer className="bg-background border-t py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-8 md:grid-cols-3 md:gap-12">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/Smart Notes.png"
                height={40}
                width={40}
                alt="Smart Notes Logo"
                className="rounded-full"
              />
              <span className="text-xl font-semibold">SMART NOTES</span>
            </Link>
            <p className="text-muted-foreground text-sm">
              Capture, organize, and enhance your ideas with AI-powered note-taking.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Contact Us</h3>
            <a
              href={`mailto:${contactEmail}`}
              className="text-muted-foreground hover:text-primary flex items-center gap-2 text-sm transition-colors"
            >
              <Mail className="size-4" />
              <span className="hover:underline">{contactEmail}</span>
            </a>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Quick Links</h3>
            <div className="flex flex-col gap-2">
              <Button
                asChild
                variant="ghost"
                className="text-muted-foreground justify-start transition-colors hover:bg-red-500/5 hover:text-red-500"
              >
                <Link href="/support">
                  <HelpCircle className="mr-2 size-4" />
                  Contact Support
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="text-muted-foreground justify-start transition-colors hover:bg-amber-500/5 hover:text-amber-500"
              >
                <Link href="/reviews">
                  <Star className="mr-2 size-4" />
                  Review Us
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="text-muted-foreground mt-12 border-t pt-8 text-center text-sm">
          <p>© {new Date().getFullYear()} Smart Notes. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
