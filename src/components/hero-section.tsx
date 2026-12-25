import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, CheckSquare, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { getUser } from "@/auth/server";
import { HeroHeader } from "./header";

const logos = [
  { src: "/VS Code.png", alt: "VS Code" },
  { src: "/React.png", alt: "React" },
  { src: "/Node JS.png", alt: "Node.js" },
  { src: "/Supabase.png", alt: "Supabase" },
  { src: "/Prisma.png", alt: "Prisma" },
  { src: "/OpenAI.png", alt: "OpenAI" },
];

export default async function HeroSection() {
  const user = await getUser();
  const isLoggedIn = Boolean(user);

  return (
    <>
      <HeroHeader isLoggedIn={isLoggedIn} />
      <main className="overflow-x-hidden">
        <section className="bg-grid-monochrome relative border-b">
          <div className="from-background via-background/60 to-background pointer-events-none absolute inset-0 bg-gradient-to-b" />

          <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-32 md:pb-28 md:pt-40">
            <div className="mx-auto max-w-3xl text-center">
              <div className="bg-background/90 text-muted-foreground mb-6 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium tracking-wide">
                <span className="bg-foreground size-1.5 rounded-full" />
                MONOCHROME WORKSPACE · AI READY
              </div>

              <h1 className="text-balance text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
                Write clearly.
                <br />
                Think in monochrome.
              </h1>

              <p className="text-muted-foreground mx-auto mt-6 max-w-xl text-pretty text-base leading-relaxed sm:text-lg">
                A distraction-free notes workspace with color-coded notebooks,
                real-time collaboration, PDF &amp; Markdown export, and built-in AI
                search.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                {isLoggedIn ? (
                  <Button asChild size="lg" className="gap-2 px-7 text-sm">
                    <Link href="/notes">
                      Open Your Workspace
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild size="lg" className="gap-2 px-7 text-sm">
                      <Link href="/sign-up">
                        Get Started Free
                        <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline" className="px-7 text-sm">
                      <Link href="/login">Login</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Minimal Monochrome Workspace Preview */}
            <div className="bg-card mx-auto mt-16 max-w-4xl overflow-hidden rounded-2xl border shadow-sm">
              <div className="bg-muted/40 flex items-center justify-between border-b px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="bg-foreground/20 size-2.5 rounded-full" />
                  <span className="bg-foreground/20 size-2.5 rounded-full" />
                  <span className="bg-foreground/20 size-2.5 rounded-full" />
                </div>
                <div className="text-muted-foreground bg-background flex items-center gap-2 rounded-md border px-3 py-1 font-mono text-[11px]">
                  <Search className="size-3" />
                  Search notes or press ⌘K
                </div>
                <div className="text-muted-foreground hidden font-mono text-[11px] sm:block">
                  smartnotes.voidness.dev
                </div>
              </div>

              <div className="grid md:grid-cols-[220px_1fr]">
                <aside className="bg-muted/20 hidden space-y-4 border-r p-4 text-xs md:block">
                  <div className="space-y-1">
                    <p className="text-muted-foreground px-2 font-mono text-[10px] uppercase tracking-wider">
                      Notebooks
                    </p>
                    <div className="bg-accent text-foreground flex items-center justify-between rounded-md px-2 py-1.5 font-medium">
                      <span className="flex items-center gap-2">
                        <BookOpen className="size-3.5" />
                        Product Specs
                      </span>
                      <span className="text-muted-foreground font-mono text-[10px]">06</span>
                    </div>
                    <div className="text-muted-foreground flex items-center justify-between rounded-md px-2 py-1.5">
                      <span className="flex items-center gap-2">
                        <BookOpen className="size-3.5" />
                        Engineering
                      </span>
                      <span className="font-mono text-[10px]">04</span>
                    </div>
                    <div className="text-muted-foreground flex items-center justify-between rounded-md px-2 py-1.5">
                      <span className="flex items-center gap-2">
                        <BookOpen className="size-3.5" />
                        Reading List
                      </span>
                      <span className="font-mono text-[10px]">03</span>
                    </div>
                  </div>
                </aside>

                <div className="space-y-4 p-6 text-left sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-semibold tracking-tight">
                      Q4 Launch Checklist
                    </h2>
                    <span className="bg-muted text-foreground inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px]">
                      <Sparkles className="size-3" />
                      AI Synced
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["launch", "security", "design"].map((tag) => (
                      <span
                        key={tag}
                        className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 font-mono text-[10px]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-2.5 pt-2 text-sm">
                    <div className="flex items-center gap-2.5">
                      <CheckSquare className="text-foreground size-4 shrink-0" />
                      <span className="text-muted-foreground line-through">
                        Enable Row Level Security on all public tables
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckSquare className="text-foreground size-4 shrink-0" />
                      <span className="text-muted-foreground line-through">
                        Deploy custom domain smartnotes.voidness.dev
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="border-border size-4 shrink-0 rounded border" />
                      <span>Ship monochrome Swiss redesign &amp; command palette</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Minimal Monochrome Tech Marquee */}
        <section className="bg-background py-10">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col items-center gap-4 md:flex-row">
              <p className="text-muted-foreground shrink-0 font-mono text-[11px] uppercase tracking-widest md:border-r md:pr-6">
                Built with
              </p>
              <div className="relative w-full overflow-hidden py-2">
                <InfiniteSlider speedOnHover={20} speed={40} gap={96}>
                  {logos.map((logo) => (
                    <div key={logo.alt} className="flex items-center">
                      <Image
                        className="logo-theme-aware h-5 w-auto object-contain"
                        src={logo.src}
                        alt={logo.alt}
                        width={110}
                        height={20}
                      />
                    </div>
                  ))}
                </InfiniteSlider>
                <div className="from-background pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r to-transparent" />
                <div className="from-background pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l to-transparent" />
                <ProgressiveBlur
                  className="pointer-events-none absolute left-0 top-0 h-full w-16"
                  direction="left"
                  blurIntensity={1}
                />
                <ProgressiveBlur
                  className="pointer-events-none absolute right-0 top-0 h-full w-16"
                  direction="right"
                  blurIntensity={1}
                />
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
