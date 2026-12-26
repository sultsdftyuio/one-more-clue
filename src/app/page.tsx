import { HomeEffects } from "@/components/home/HomeEffects";
import { DuolingoLanding } from "@/components/landing/DuolingoLanding";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { gameOpen, playCta } from "@/lib/game-open";

export default function Home() {
  // Every play button flows straight into Case 001's world room.
  const play = {
    href: playCta().href,
    label: gameOpen() ? "Get Started — Case 001 Free" : playCta().label,
  };
  return (
    <HomeEffects>
      <main data-home>
        <DuolingoLanding play={play} />
      </main>
      <SiteFooter />
    </HomeEffects>
  );
}
