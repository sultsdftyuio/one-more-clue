"use client";

import type { ComponentType } from "react";
import type { Act } from "@/components/game/context";
import type { PlayerView } from "@/lib/game/engine";
import type { SideJobView } from "@/lib/game/helps";
import type { CaseSuspect } from "@/lib/game/types";
import { shortName } from "@/lib/world/cast";
import { SideJobFrame, type GameProps, type Stars } from "./frame";
import { CoffeeRun, Penalty, PrintIt, Rewire } from "./games-a";
import { Breathe, Race, Tea } from "./games-b";
import { PackCase, TimeBarrier, WatchMonitors } from "./games-c";

type GameSpec = {
  /** The job's name on screen: short, a word or two. */
  title: (suspect: string | null) => string;
  prompt: string;
  backdrop: string;
  Game: ComponentType<GameProps & { who?: CaseSuspect }>;
};

/**
 * The side-job games by the `game` a case's job names (src/data/cases/<case>.world.ts). The moves repeat on purpose
 * (tap on time, swipe, tap to stack, turn tiles, drag in order, hold and let go, trace), so another case can give
 * them new skins. Prompts are a few words: the pictures do the explaining.
 */
export const GAMES: Record<string, GameSpec> = {
  "coffee-run": { title: () => "Coffee run", prompt: "Tap Pour on green", backdrop: "bg-[#E9DFC9]", Game: CoffeeRun },
  penalty: { title: () => "Penalty", prompt: "Swipe up to shoot", backdrop: "bg-[#0E1430]", Game: ({ onDone, who }) => <Penalty onDone={onDone} keeper={who} /> },
  "print-it": { title: () => "Print it", prompt: "Tap to stack", backdrop: "bg-[linear-gradient(#1d2340,#2a2f4d)]", Game: PrintIt },
  rewire: { title: () => "Rewire", prompt: "Tap a tile to turn it", backdrop: "bg-[linear-gradient(#1c1d27,#2a2c3c)]", Game: Rewire },
  tea: { title: (s) => `Tea for ${s ?? "them"}`, prompt: "Drag them in, in order", backdrop: "bg-[#3B7C72]", Game: ({ onDone, who }) => <Tea onDone={onDone} host={who} /> },
  breathe: { title: () => "Breathe", prompt: "Hold, then let go on the ring", backdrop: "bg-[#25304a]", Game: ({ onDone, who }) => <Breathe onDone={onDone} friend={who} /> },
  race: { title: (s) => `Race ${s ?? ""}`.trim(), prompt: "Trace the wire, fast", backdrop: "bg-[#6E7A92]", Game: ({ onDone, who }) => <Race onDone={onDone} rival={who} /> },
  "pack-case": { title: () => "Pack the case", prompt: "Tap the slot it fits", backdrop: "bg-[#3E4F58]", Game: PackCase },
  "watch-monitors": { title: () => "Night watch", prompt: "Tap each alert", backdrop: "bg-[#3B4660]", Game: WatchMonitors },
  "time-barrier": { title: () => "Time the barrier", prompt: "Go when it's up", backdrop: "bg-[#0E1430]", Game: TimeBarrier },
};

type JobSkin = { title: (suspect: string | null) => string; prompt: string; backdrop: string };

/** Case-themed skins for Cases 002–004 side jobs, giving each building its own look and voice. */
const JOB_SKINS: Record<string, JobSkin> = {
  // Case 002 — KNHT 99.1 FM (midnight teal, amber & ON AIR crimson)
  "coffee-green": { title: () => "Green room brew", prompt: "Pour when the VU meter hits green", backdrop: "bg-[linear-gradient(#1b2938,#2d3a4b)]" },
  "rewire-bay": { title: () => "Patch the bay", prompt: "Turn each cable to restore signal", backdrop: "bg-[linear-gradient(#121a2a,#1f2d44)]" },
  "tea-darla": { title: (s) => `Midnight tea for ${s ?? "Darla"}`, prompt: "Drag the cuppa in order", backdrop: "bg-[linear-gradient(#3b2328,#221822)]" },
  "breathe-tess": { title: () => "Dead-air breather", prompt: "Hold & release on the ON AIR ring", backdrop: "bg-[linear-gradient(#1d2238,#341822)]" },
  "race-gus": { title: (s) => `Cue the tape with ${s ?? "Gus"}`, prompt: "Trace the patch lead, fast", backdrop: "bg-[linear-gradient(#182732,#283c48)]" },
  "penalty-vince": { title: () => "Studio mic drop", prompt: "Swipe up to nail the cue", backdrop: "bg-[linear-gradient(#17142b,#2e1726)]" },
  // Case 003 — Maison Lune (burgundy, brass & warm bistro cream)
  "coffee-bistro": { title: () => "Pull an espresso", prompt: "Tap Pour at the golden crema", backdrop: "bg-[linear-gradient(#3d1c22,#5c2a30)]" },
  "pack-crate": { title: () => "Pack the cellar crate", prompt: "Tap the slot each bottle fits", backdrop: "bg-[linear-gradient(#2c221e,#4a382e)]" },
  "tea-ruth": { title: (s) => `Chamomile for ${s ?? "Ruth"}`, prompt: "Steep the cup in order", backdrop: "bg-[linear-gradient(#422628,#633e34)]" },
  "breathe-amelie": { title: () => "Kitchen calm", prompt: "Hold & release before service", backdrop: "bg-[linear-gradient(#2b1820,#47242c)]" },
  "race-olu": { title: (s) => `Plate rush with ${s ?? "Olu"}`, prompt: "Trace the pass line, fast", backdrop: "bg-[linear-gradient(#382026,#5a3a30)]" },
  "penalty-bertrand": { title: () => "Cork pop", prompt: "Swipe up to clear the table", backdrop: "bg-[linear-gradient(#261218,#421f26)]" },
  // Case 004 — Pinecrest Lodge (alpine cedar, hearth amber & frosty slate)
  "cocoa-lounge": { title: () => "Hot cocoa run", prompt: "Tap Pour at the warm peak", backdrop: "bg-[linear-gradient(#472d1e,#6b442b)]" },
  "rewire-lodge": { title: () => "Reset the breakers", prompt: "Turn each fuse link to power up", backdrop: "bg-[linear-gradient(#182438,#283b58)]" },
  "tea-otto": { title: (s) => `Fireside tea for ${s ?? "Otto"}`, prompt: "Drag the brew in order", backdrop: "bg-[linear-gradient(#3d271c,#593826)]" },
  "breathe-lily": { title: () => "Catch your breath", prompt: "Hold & release in the mountain air", backdrop: "bg-[linear-gradient(#1a2b44,#2c4466)]" },
  "race-reginald": { title: (s) => `Sort the boots with ${s ?? "Reginald"}`, prompt: "Trace the trail, fast", backdrop: "bg-[linear-gradient(#2c2420,#473930)]" },
  "penalty-greta": { title: () => "Snowball toss", prompt: "Swipe up to hit the mark", backdrop: "bg-[linear-gradient(#122036,#243b5c)]" },
};

/** A side job, played: the frame, the game, and the help sent to the team when it ends. */
export function SideJob({ job, view, act, roomName, onClose }: { job: SideJobView; view: PlayerView; act: Act; roomName: string; onClose: () => void }) {
  const spec = GAMES[job.game];
  if (!spec) return null;
  const skin = JOB_SKINS[job.id];
  const suspect = job.suspect ? view.case.suspects.find((s) => s.id === job.suspect!.id) : undefined;
  const short = suspect ? shortName(suspect.name) : null;
  const { Game } = spec;
  return (
    <SideJobFrame
      title={(skin?.title ?? spec.title)(short)}
      place={short ? `Favour · ${short}` : `Odd job · ${roomName}`}
      help={job.help}
      helpText={(stars: Stars) => (job.help === "coffee" ? (stars === 3 ? "Two coffees" : "A coffee") : job.help === "lightbulb" ? "A Lightbulb" : `Sore spot: ${short ?? "?"}`)}
      backdrop={skin?.backdrop ?? spec.backdrop}
      prompt={skin?.prompt ?? spec.prompt}
      onFinish={(stars) => act({ type: "sideJob", job: job.id, stars })}
      onClose={onClose}
    >
      {(done) => <Game onDone={done} who={suspect} />}
    </SideJobFrame>
  );
}
