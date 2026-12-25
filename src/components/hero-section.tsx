import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { HeroHeader } from "./header";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { getUser } from "@/auth/server";

const logos = [
  { src: "/VS Code.png", alt: "VS Code", h: 20 },
  { src: "/React.png", alt: "React", h: 16 },
  { src: "/Node JS.png", alt: "Node.js", h: 16 },
  { src: "/Supabase.png", alt: "Supabase", h: 20 },
  { src: "/Prisma.png", alt: "Prisma", h: 20 },
  { src: "/OpenAI.png", alt: "OpenAI", h: 16 },
];

export default async function HeroSection() {
  const user = await getUser();
  const isLoggedIn = Boolean(user);

  return (
    <>
      <HeroHeader isLoggedIn={isLoggedIn} />
      <main className="overflow-x-hidden">
        <section className="bg-background relative overflow-hidden">
          <div className="pb-24 pt-12 md:pb-32 lg:pb-48 lg:pt-40">
            <div className="relative mx-auto flex max-w-6xl flex-col px-6 lg:block">
              <div className="relative z-20 mx-auto max-w-lg text-center lg:ml-0 lg:w-1/2 lg:text-left">
                <h1 className="mt-8 text-balance text-5xl font-medium md:text-6xl lg:mt-16 xl:text-7xl">
                  Write faster. Stay organized.
                </h1>
                <p className="text-muted-foreground mt-6 text-pretty text-lg">
                  A clean, AI-powered workspace for notes, notebooks, real-time
                  collaboration, and instant PDF/Markdown export.
                </p>

                <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                  {isLoggedIn ? (
                    <Button asChild size="lg" className="px-6 text-base">
                      <Link href="/notes">Go to your notes →</Link>
                    </Button>
                  ) : (
                    <>
                      <Button asChild size="lg" className="px-6 text-base">
                        <Link href="/sign-up">Get Started Free</Link>
                      </Button>
                      <Button asChild size="lg" variant="ghost" className="px-6 text-base">
                        <Link href="/login">Login</Link>
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <Image
                className="smart-notes-hero-image order-first ml-auto h-56 w-full object-cover sm:h-96 lg:absolute lg:inset-0 lg:-right-20 lg:-top-96 lg:order-last lg:z-10 lg:h-max lg:w-2/3 lg:object-contain"
                src="/Smart Notes.png"
                alt="Smart Notes Logo"
                height={3000}
                width={2000}
                priority
              />
            </div>
          </div>
        </section>

        <section className="bg-background pb-16 md:pb-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col items-center md:flex-row">
              <div className="md:max-w-44 md:border-r md:pr-6">
                <p className="text-muted-foreground text-end text-sm">Powered by</p>
              </div>
              <div className="relative py-6 md:w-[calc(100%-11rem)]">
                <InfiniteSlider speedOnHover={20} speed={40} gap={112}>
                  {logos.map((logo) => (
                    <div key={logo.alt} className="flex items-center">
                      <Image
                        className="logo-theme-aware mx-auto h-5 w-auto object-contain"
                        src={logo.src}
                        alt={logo.alt}
                        width={120}
                        height={logo.h}
                      />
                    </div>
                  ))}
                </InfiniteSlider>
                <div className="from-background pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r to-transparent" />
                <div className="from-background pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l to-transparent" />
                <ProgressiveBlur
                  className="pointer-events-none absolute left-0 top-0 h-full w-20"
                  direction="left"
                  blurIntensity={1}
                />
                <ProgressiveBlur
                  className="pointer-events-none absolute right-0 top-0 h-full w-20"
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
