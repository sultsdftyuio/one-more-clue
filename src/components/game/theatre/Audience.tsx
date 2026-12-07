"use client";

import { useState } from "react";
import type { PlayerView } from "@/lib/game/engine";
import type { CheerKind } from "@/lib/game/types";
import type { Act } from "../context";
import { play } from "../audio/sound";
import { VoiceControl } from "../live/VoiceControl";
import { Icon } from "../ui/Icon";
import { CastCards, HowTonight, SeatRow, SoundSwitches, Trailer, useCheerBursts } from "./parts";

/** How a night plays, in the landing page's words, adjusted for where the film plays. */
export function nightSteps(view: PlayerView, host: string) {
  const opening = !view.case.cinematic
    ? "The story of the night, on every phone."
    : view.mode === "together"
      ? `A short film, on ${host}'s screen.`
      : "A short film, on every phone.";
  return [
    { title: "Watch it open", text: opening },
    { title: "Work your role", text: "Explore your clues and tools." },
    { title: "Show your proof", text: "Pin it and vote on it together." },
    { title: "Catch the lie", text: "Break their story with proof." },
  ];
}

const CHEERS: { kind: CheerKind; label: string }[] = [
  { kind: "popcorn", label: "Popcorn" },
  { kind: "shh", label: "Shh!" },
  { kind: "ooh", label: "Ooh!" },
];

/**
 * A friend's lobby: they're in the audience. The case's vertical trailer plays whole over a blurred
 * poster, they pick a seat ("Sit here") and throw popcorn while the host gets ready to roll the film.
 */
export function Audience({ view, act, onShare, nameSlot }: { view: PlayerView; act: Act; onShare: () => void; nameSlot: React.ReactNode }) {
  const host = view.players.find((p) => p.isHost)?.name ?? "the host";
  const { bursts, mine } = useCheerBursts(view);
  const [cooling, setCooling] = useState(false);
  const together = view.mode === "together";
  const open = view.players.length < view.case.maxPlayers;

  const cheer = (kind: CheerKind) => {
    if (cooling) return;
    setCooling(true);
    window.setTimeout(() => setCooling(false), 800);
    play("tap");
    mine(kind);
    void act({ type: "cheer", kind });
  };

  return (
    <div className="mx-auto max-w-xl px-4 pt-5 pb-24 lg:max-w-6xl lg:px-8 lg:pt-8">
      <header className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-extrabold tracking-[0.2em] text-mustard uppercase">{view.case.code}</p>
          <h1 className="truncate font-display text-2xl sm:text-3xl">{view.case.title}</h1>
        </div>
        <p className="shrink-0 rounded-full border border-white/15 bg-white/8 px-3 py-1 font-mono text-sm font-extrabold">Room {view.code}</p>
      </header>

      <div className="mt-5 grid gap-6 lg:grid-cols-2 lg:gap-12">
        <div className="grid content-start gap-6">
          <div className="relative h-64 overflow-hidden rounded-3xl border-2 border-white/10 sm:h-80">
            <Trailer view={view} />
            <span className="absolute top-3 left-3 z-[2] rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-extrabold text-cream/90">Trailer</span>
            <p className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-b from-transparent to-black/85 px-3 pt-6 pb-2.5 text-center text-sm font-extrabold">
              The film starts when {host} rolls it
            </p>
          </div>

          <HowTonight steps={nightSteps(view, host)} />
        </div>

        <div className="grid content-start gap-6">
          <section className="rounded-3xl border-2 border-white/10 bg-[#131720] p-4 sm:p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl">Pick your seat</h2>
              <p className="text-xs font-extrabold text-cream/60">
                {view.players.length} of {view.case.maxPlayers} here
              </p>
            </div>
            <div className="mt-8">
              <SeatRow view={view} bursts={bursts} freeLabel="Sit here" onSeat={(seat) => void act({ type: "sit", seat })} />
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-cream/70">
              {nameSlot}
              {open && (
                <button type="button" onClick={onShare} className="inline-flex min-h-[40px] items-center gap-1.5 font-extrabold text-mustard hover:text-cream">
                  <Icon name="share" className="size-4" /> Invite a friend
                </button>
              )}
            </div>
          </section>

          <section aria-label="While you wait" className="flex items-center gap-2">
            <span className="mr-1 text-sm font-extrabold text-cream/60">While you wait</span>
            {CHEERS.map((c) => (
              <button
                key={c.kind}
                type="button"
                onClick={() => cheer(c.kind)}
                className="min-h-[44px] flex-1 rounded-full border border-white/10 bg-white/8 px-2 text-sm font-extrabold text-cream transition-transform hover:bg-white/12 active:scale-95"
              >
                {c.label}
              </button>
            ))}
          </section>

          <section className="grid gap-3 rounded-3xl border-2 border-white/10 bg-[#131720] p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-cream/70">
              <Icon name="speaker" className="size-4 shrink-0" />
              {together ? `Same room: the film and music play on ${host}'s device.` : "Apart: the film plays on every phone, with voice chat."}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SoundSwitches />
              {!together && <VoiceControl compact />}
            </div>
          </section>

          <CastCards view={view} />
        </div>
      </div>
    </div>
  );
}
