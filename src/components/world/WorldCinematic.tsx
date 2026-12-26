"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Music, play, speak, type Sfx } from "@/components/game/audio/sound";
import type { CameraTarget, WorldStore } from "@/lib/world/store";

export type CinematicShot = {
  /** Duration of this shot in milliseconds. */
  ms: number;
  /** Where the live Phaser camera moves/glides for this shot. */
  target: CameraTarget;
  /** Optional chapter / scene eyebrow label (e.g. "11:40 PM · HARBOR FM"). */
  kicker?: string;
  /** Optional noir caption typed out live with voice blips. */
  caption?: string;
  /** Optional speaker voice seed for typewriter blips. */
  voice?: string;
  /** Optional big title card over the shot (e.g. "NIGHT 1 · COZY HARBOR"). */
  title?: string;
  /** Optional sound cue fired at the start of the shot. */
  sfx?: Sfx;
  /** Optional character emote popped live during the shot! */
  emote?: { sticker: string; icon: string; label: string };
};

/**
 * Reusable, 100% art-agnostic In-Engine Phaser Cinematic Director!
 * Uses smooth cinema letterbox bars, live Phaser camera choreography, adaptive briefing music,
 * typewriter noir captions with character voice blips, and live character reactions — zero MP4 files.
 */
export function WorldCinematic({
  store,
  shots,
  onDone,
}: {
  store: WorldStore;
  shots: CinematicShot[];
  onDone: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [closing, setClosing] = useState(false);
  const doneRef = useRef(false);
  const closeTimer = useRef<number | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const shot = shots[index];

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      onDoneRef.current();
    }, 300);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  // Switch to atmospheric briefing score while cinematic plays, restore investigation score on exit.
  useEffect(() => {
    Music.want("briefing", 1, "noir");
    return () => {
      Music.want("investigation", 1, "noir");
    };
  }, []);

  // Drive camera, SFX, live emotes, and advance through shots cleanly.
  useEffect(() => {
    if (!shot) {
      finish();
      return;
    }
    const s = store.getState();
    s.look(shot.target);
    if (shot.sfx) play(shot.sfx);
    if (shot.emote) {
      s.addEmote({ by: "cine", sticker: shot.emote.sticker, icon: shot.emote.icon, label: shot.emote.label, at: Date.now() });
    }
    const timer = window.setTimeout(() => {
      if (index + 1 < shots.length) setIndex((i) => i + 1);
      else finish();
    }, shot.ms);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, shots, store]);

  // Typewriter caption with unique character voice blips!
  useEffect(() => {
    const line = shot?.caption ?? "";
    setTyped("");
    if (!line) return;
    let pos = 0;
    const iv = window.setInterval(() => {
      pos += 2;
      setTyped(line.slice(0, pos));
      if (shot?.voice && pos % 4 === 0) speak(shot.voice);
      else if (pos % 6 === 0) play("type");
      if (pos >= line.length) window.clearInterval(iv);
    }, 28);
    return () => window.clearInterval(iv);
  }, [index, shot?.caption, shot?.voice]);

  // Allow instant skip with Space, Enter, or Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        if (!doneRef.current) play("tap");
        finish();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [finish]);

  if (!shot) return null;

  return (
    <div
      role="dialog"
      aria-label="Opening cinematic"
      className={`pointer-events-auto fixed inset-0 z-40 flex flex-col justify-between transition-opacity duration-300 ${closing ? "opacity-0" : "opacity-100"}`}
    >
      {/* Top cinema letterbox bar */}
      <div className="flex h-16 items-center justify-between bg-[#060812] px-5 shadow-[0_8px_32px_rgba(0,0,0,0.75)] sm:h-20">
        <div className="flex items-center gap-2.5">
          <span className="inline-block size-2.5 animate-pulse rounded-full bg-coral" />
          <span className="font-mono text-xs font-bold tracking-[0.22em] text-cream/75 uppercase">
            {shot.kicker ?? "COZY HARBOR · LIVE"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            play("tap");
            finish();
          }}
          className="rounded-full border-2 border-cream/30 bg-white/10 px-3.5 py-1 text-xs font-extrabold text-cream transition hover:border-mustard hover:text-mustard cursor-pointer"
        >
          Skip [Space]
        </button>
      </div>

      {/* Optional dramatic center title card */}
      <div className="pointer-events-none flex flex-1 items-center justify-center px-6">
        {shot.title && (
          <div key={shot.title} className="animate-pop-in text-center">
            {shot.kicker && (
              <p className="mb-2 font-mono text-xs font-black tracking-[0.3em] text-mustard uppercase [text-shadow:0_2px_12px_#000]">
                {shot.kicker}
              </p>
            )}
            <h1 className="font-display text-4xl text-cream sm:text-6xl [text-shadow:0_4px_24px_rgba(0,0,0,0.9)]">
              {shot.title}
            </h1>
          </div>
        )}
      </div>

      {/* Bottom cinema letterbox bar with live typed caption + shot progress dots */}
      <div className="flex min-h-20 flex-col items-center justify-center gap-2 bg-[#060812] px-6 py-3 text-center shadow-[0_-8px_32px_rgba(0,0,0,0.75)] sm:min-h-24">
        {typed ? (
          <p className="max-w-2xl text-sm font-bold leading-snug text-cream sm:text-base">{typed}</p>
        ) : (
          <p className="text-xs font-semibold tracking-widest text-cream/40 uppercase">•••</p>
        )}
        <div className="flex items-center gap-1.5">
          {shots.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-mustard" : i < index ? "w-2 bg-cream/60" : "w-2 bg-cream/20"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
