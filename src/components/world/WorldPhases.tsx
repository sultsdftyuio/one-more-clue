"use client";

import { Briefing } from "@/components/game/Briefing";
import type { Act } from "@/components/game/context";
import { Lobby } from "@/components/game/Lobby";
import { Reveal } from "@/components/game/Reveal";
import type { PlayerView } from "@/lib/game/engine";

/**
 * The cinema lobby, the opening film / role deal (with CurtainUp), and the morning newspaper
 * ending review over the world building. Keeping Phaser mounted underneath means the building
 * is already loaded and warm the moment the team clicks Ready into the investigation.
 */
export function WorldPhaseLayer({ view, act, busy }: { view: PlayerView; act: Act; busy: boolean }) {
  if (view.phase === "lobby") {
    return (
      <div className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-[#0b0d12]">
        <Lobby view={view} act={act} busy={busy} world />
      </div>
    );
  }
  if (view.phase !== "briefing" && view.phase !== "reveal") return null;
  return (
    <div className="fixed inset-0 z-40 overflow-x-hidden overflow-y-auto overscroll-contain bg-night/95 px-4 pt-5 pb-16 backdrop-blur-sm sm:px-6">
      {view.phase === "briefing" ? <Briefing view={view} act={act} busy={busy} /> : <Reveal view={view} act={act} busy={busy} world />}
    </div>
  );
}
