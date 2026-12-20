import { HomeEffects } from "@/components/home/HomeEffects";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MiniCase } from "@/components/mini-case/MiniCase";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { MidnightMap } from "@/components/story-landing/MidnightMap";
import { NightShift } from "@/components/story-landing/NightShift";
import { StoryPrologue } from "@/components/story-landing/StoryPrologue";
import { Scallop } from "@/components/ui/Scallop";
import { gameOpen, playCta } from "@/lib/game-open";

export default function Home() {
  // Every play button flows straight into Case 001's world room.
  const play = { href: playCta().href, label: gameOpen() ? "Step into Case 001 (Free)" : playCta().label };
  return (
    <HomeEffects>
      <SiteHeader />
      <main data-home>
        <StoryPrologue play={play} />
        <Scallop top="#1B1F3B" bottom="#F8F1E1" />
        <NightShift />
        <Scallop top="#F8F1E1" bottom="#1A2145" />
        <MidnightMap play={play} />
        <Scallop top="#1A2145" bottom="var(--color-night)" />
        <MiniCase play={play} />
        <Scallop top="var(--color-ink)" bottom="var(--color-cream)" />
        <HowItWorks />
        <Scallop top="var(--color-cream)" bottom="var(--color-night)" />
        <Faq />
        <Scallop top="var(--color-night)" bottom="var(--color-mustard)" />
        <FinalCta />
      </main>
      <SiteFooter />
    </HomeEffects>
  );
}
