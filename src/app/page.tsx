import Features from "@/components/features-4";
import HeroSection from "@/components/hero-section";
import TeamSection from "@/components/team";
import Footer from "@/components/footer";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <HeroSection />
      <Features />
      <TeamSection />
      <Footer />
    </>
  );
}
