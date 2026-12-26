"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { play, type Sfx } from "@/components/game/audio/sound";
import type { PlayerView } from "@/lib/game/engine";
import { cx } from "@/lib/cx";
import type { EmoteAnim } from "@/lib/world/anim";
import { plateToScreen } from "@/lib/world/camera";
import { roomAt, spriteOf } from "@/lib/world/geometry";
import type { WorldPlate } from "@/lib/world/plates";
import type { Mood } from "@/lib/world/sprites";
import type { WorldEmote, WorldState } from "@/lib/world/store";
import { roundButton } from "./WorldHud";
import { useWorld, useWorldStore } from "./useWorld";

/** How long a comic emote bubble floats over a detective's head. */
const EMOTE_MS = 3400;

export type EmotePreset = {
  key: string;
  icon: string;
  label: string;
  sfx: Sfx;
  anim: EmoteAnim;
  ping?: boolean;
  /** How a nearby suspect reacts emotionally (and physically!) if you flash this emote at them. */
  reactMood?: Mood;
  reactAnim?: EmoteAnim;
  reactIcon?: string;
  reactLine?: string;
};

export const EMOTES: EmotePreset[] = [
  { key: "1", icon: "👋", label: "Hey!", sfx: "emoteWave", anim: "wave", reactMood: "smug", reactAnim: "wave", reactIcon: "😊", reactLine: "Evening, detective!" },
  { key: "2", icon: "🔍", label: "Clue!", sfx: "found", anim: "inspect", reactMood: "nervous", reactAnim: "gasp", reactIcon: "👀", reactLine: "Wait—what did you find?" },
  { key: "3", icon: "🤨", label: "Sus...", sfx: "emoteSus", anim: "sus", reactMood: "nervous", reactAnim: "gasp", reactIcon: "😅", reactLine: "Hey! Why are you looking at me?!" },
  { key: "4", icon: "👉", label: "Come here!", sfx: "ping", anim: "point", ping: true },
  { key: "5", icon: "😱", label: "Wait what?!", sfx: "emoteGasp", anim: "gasp", reactMood: "shocked", reactAnim: "gasp", reactIcon: "❗", reactLine: "Whoa—don't scare me like that!" },
  { key: "6", icon: "💡", label: "Idea!", sfx: "emoteHappy", anim: "idea", reactMood: "nervous", reactAnim: "sus", reactIcon: "😳", reactLine: "Uh oh..." },
  { key: "7", icon: "☕", label: "Help!", sfx: "tap", anim: "coffee" },
  { key: "8", icon: "🎉", label: "Nailed it!", sfx: "emoteHappy", anim: "cheer", reactMood: "smug", reactAnim: "cheer", reactIcon: "👏", reactLine: "Nice catch!" },
];

function keysAreFree(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return false;
  return !document.querySelector('[role="dialog"], [role="menu"][aria-label="What to use"], [data-world-interview]');
}

/**
 * Floating comic reaction stickers above detectives, tracked smoothly in world coordinates,
 * plus automatic golden sparkle bursts + cheer stickers whenever a teammate finds or pins evidence!
 */
export function WorldEmoteBubbles({
  plate,
  view,
  stickers,
}: {
  plate: WorldPlate;
  view: PlayerView | null;
  stickers: Record<string, string>;
}) {
  const store = useWorldStore();
  const emotes = useWorld((s) => s.emotes);
  const rewinding = useWorld((s) => s.rewind.open);
  const [now, setNow] = useState(() => Date.now());
  const nodes = useRef(new Map<string, HTMLDivElement>());

  const live = emotes.filter((e) => now - e.at < EMOTE_MS);
  const key = (e: WorldEmote) => `${e.sticker}:${e.at}`;
  const liveKey = live.map(key).join("|");

  // Expire finished emotes smoothly.
  useEffect(() => {
    if (!live.length) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 400);
    return () => window.clearTimeout(timer);
  }, [live.length, now]);
  useEffect(() => setNow(Date.now()), [emotes]);

  // Watch the game's activity feed: whenever anyone uncovers new evidence or pins proof,
  // pop a golden sparkle burst right over their detective in the world!
  const seenActivity = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!view || view.phase !== "investigation") return;
    const items = view.activity ?? [];
    if (seenActivity.current === null) {
      seenActivity.current = new Set(items.map((a) => `${a.at}:${a.text}`));
      return;
    }
    for (const a of items) {
      const id = `${a.at}:${a.text}`;
      if (seenActivity.current.has(id)) continue;
      seenActivity.current.add(id);
      const sticker = a.who ? stickers[a.who] : null;
      if (!sticker) continue;
      const lower = a.text.toLowerCase();
      if (lower.includes("pinned") || lower.includes("found") || lower.includes("spotted") || lower.includes("cracked") || lower.includes("pulled") || lower.includes("caught")) {
        store.getState().addEmote({
          by: a.who ?? "",
          sticker,
          icon: lower.includes("pinned") ? "📌" : "✨",
          label: lower.includes("pinned") ? "Pinned!" : "New clue!",
          at: Date.now(),
        });
      }
    }
  }, [view, stickers, store]);

  // Position every active emote right over its detective's head.
  useLayoutEffect(() => {
    const place = (s: WorldState) => {
      if (!s.viewport.w || !Number.isFinite(s.camera.x) || !Number.isFinite(s.camera.zoom) || s.camera.zoom <= 0) return;
      for (const e of s.emotes) {
        const node = nodes.current.get(key(e));
        if (!node) continue;
        const def = plate.people.find((p) => p.id === e.sticker);
        if (!def) continue;
        const pos = s.positions[e.sticker] ?? { x: def.x, z: def.z };
        const sp = spriteOf(plate, { ...def, x: pos.x, z: pos.z });
        const head = plateToScreen(s.camera, s.viewport, sp.feet.x, sp.box.y - 16);
        if (!Number.isFinite(head.x) || !Number.isFinite(head.y)) continue;
        node.style.transform = `translate3d(${head.x.toFixed(1)}px, ${head.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };
    place(store.getState());
    return store.subscribe((s, prev) => {
      if (s.camera !== prev.camera || s.viewport !== prev.viewport || s.positions !== prev.positions || s.emotes !== prev.emotes) place(s);
    });
  }, [store, plate, liveKey]);

  if (rewinding || !live.length) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-live="polite">
      {live.map((e) => (
        <div
          key={key(e)}
          ref={(node) => {
            if (node) nodes.current.set(key(e), node);
            else nodes.current.delete(key(e));
          }}
          className="absolute top-0 left-0 will-change-transform"
        >
          <div className="animate-pop-in relative flex items-center gap-1.5 rounded-full border-[3px] border-ink bg-cream px-3 py-1 text-ink shadow-pop-sm">
            <span className="text-lg leading-none" aria-hidden="true">
              {e.icon}
            </span>
            {e.label && <span className="font-display text-sm leading-none whitespace-nowrap">{e.label}</span>}
            <span
              aria-hidden="true"
              className="absolute -bottom-2 left-1/2 size-3 -translate-x-1/2 rotate-45 border-r-[3px] border-b-[3px] border-ink bg-cream"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Compact emote trigger for the camera dock + keyboard shortcuts (1-6 to emote, Q to quick-ping here).
 */
export function WorldEmoteControls({
  onEmote,
  onPingHere,
  disabled = false,
}: {
  onEmote: (preset: EmotePreset) => void;
  onPingHere: () => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const lastFired = useRef(0);

  const fire = (preset: EmotePreset) => {
    const now = Date.now();
    if (now - lastFired.current < 420) return;
    lastFired.current = now;
    play(preset.sfx);
    onEmote(preset);
    if (preset.ping) onPingHere();
    setOpen(false);
  };

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !keysAreFree(e.target)) return;
      if (e.key === "q" || e.key === "Q") {
        fire(EMOTES[3]);
        return;
      }
      const preset = EMOTES.find((p) => p.key === e.key);
      if (preset) fire(preset);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, onEmote, onPingHere]);

  if (disabled) return null;
  return (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Quick emotes (keys 1 to 8, or Q to ping)"
        title="Emotes (1–8) · Quick ping (Q)"
        aria-pressed={open}
        className={roundButton}
      >
        <span className="text-lg leading-none" aria-hidden="true">
          👋
        </span>
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Reactions"
          className="animate-pop-in absolute right-14 bottom-0 z-30 flex items-center gap-1 rounded-full border-[3px] border-ink bg-night/95 p-1.5 shadow-card sm:right-auto sm:bottom-14 sm:left-0"
        >
          {EMOTES.map((p) => (
            <button
              key={p.key}
              type="button"
              role="menuitem"
              onClick={() => fire(p)}
              title={`${p.label} (key ${p.key})`}
              className="group relative flex items-center gap-1 rounded-full border-2 border-transparent px-2 py-1 text-cream transition hover:border-mustard hover:bg-mustard/15 active:scale-95"
            >
              <span className="text-lg leading-none">{p.icon}</span>
              <span className="hidden text-xs font-extrabold whitespace-nowrap sm:inline">{p.label}</span>
              <span className="hidden rounded bg-white/10 px-1 font-mono text-[10px] text-cream/60 md:inline">{p.key}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Cinematic room entry banner: when your detective walks into a new room,
 * glides in briefly near top-center ("FIRST FLOOR · LAB 4") and fades away cleanly.
 */
export function WorldRoomBanner({ plate, mine }: { plate: WorldPlate; mine: string | null }) {
  const store = useWorldStore();
  const rewinding = useWorld((s) => s.rewind.open);
  const [banner, setBanner] = useState<{ room: string; floor: string; key: number } | null>(null);
  const lastRoom = useRef<string | null>(null);

  useEffect(() => {
    lastRoom.current = null;
    if (!mine) return;
    const base = plate.people.find((p) => p.id === mine);
    const check = (s: WorldState) => {
      const pos = s.positions[mine] ?? (base ? { x: base.x, z: base.z } : null);
      if (!pos) return;
      const roomId = roomAt(plate, pos.x, pos.z);
      if (!roomId) return;
      if (lastRoom.current === null) {
        lastRoom.current = roomId;
        return;
      }
      if (roomId !== lastRoom.current) {
        lastRoom.current = roomId;
        const room = plate.rooms.find((r) => r.id === roomId);
        if (!room) return;
        play("door");
        const floor = room.id === "outside" || room.id === "alley" || room.id === "pier" || room.id === "lane" ? "OUTSIDE" : room.z0 >= 250 ? "UPSTAIRS" : "GROUND FLOOR";
        setBanner({ room: room.name, floor, key: Date.now() });
      }
    };
    check(store.getState());
    return store.subscribe((s, prev) => {
      if (s.positions !== prev.positions) check(s);
    });
  }, [store, plate, mine]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 2200);
    return () => window.clearTimeout(timer);
  }, [banner]);

  if (!banner || rewinding) return null;
  return (
    <div
      key={banner.key}
      aria-live="polite"
      className="pointer-events-none fixed top-16 left-1/2 z-10 -translate-x-1/2 animate-pop-in"
    >
      <div className="flex items-center gap-2 rounded-full border-2 border-ink bg-night/90 px-4 py-1 text-center shadow-pop-sm">
        <span className="text-[10px] font-black tracking-[0.18em] text-mustard uppercase">{banner.floor}</span>
        <span className="text-cream/35" aria-hidden="true">·</span>
        <span className="font-display text-base leading-none text-cream">{banner.room}</span>
      </div>
    </div>
  );
}
