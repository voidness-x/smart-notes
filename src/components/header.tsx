"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import DarkModeToggle from "./ui/DarkModeToggle";
import { Button } from "./ui/button";

const menuItems = [
  { name: "Features", href: "#features" },
  { name: "Built With", href: "#built-with" },
  { name: "Reviews", href: "/reviews" },
];

type HeroHeaderProps = {
  isLoggedIn?: boolean;
};

export const HeroHeader = ({ isLoggedIn = false }: HeroHeaderProps) => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4">
      <nav className="bg-background/80 mx-auto flex max-w-6xl items-center justify-between rounded-2xl border px-4 py-2.5 backdrop-blur-xl sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/Smart Notes.png"
            alt="Smart Notes"
            width={28}
            height={28}
            className="size-7 rounded-full"
            priority
          />
          <span className="text-sm font-semibold tracking-tight">SMART NOTES</span>
        </Link>

        <ul className="hidden items-center gap-7 text-sm md:flex">
          {menuItems.map((item) => (
            <li key={item.name}>
              <Link
                href={item.href}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 md:flex">
          <DarkModeToggle />
          {isLoggedIn ? (
            <Button asChild size="sm">
              <Link href="/notes">Open Notes</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <DarkModeToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="size-9"
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </div>
      </nav>

      {menuOpen && (
        <div className="bg-background/95 mx-auto mt-2 max-w-6xl space-y-3 rounded-2xl border p-4 backdrop-blur-xl md:hidden">
          <ul className="space-y-2 text-sm">
            {menuItems.map((item) => (
              <li key={item.name}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="text-muted-foreground hover:text-foreground block rounded-md px-2 py-1.5 transition-colors"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 border-t pt-3">
            {isLoggedIn ? (
              <Button asChild size="sm" className="w-full">
                <Link href="/notes" onClick={() => setMenuOpen(false)}>
                  Open Notes
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/login" onClick={() => setMenuOpen(false)}>
                    Login
                  </Link>
                </Button>
                <Button asChild size="sm" className="w-full">
                  <Link href="/sign-up" onClick={() => setMenuOpen(false)}>
                    Get Started
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
