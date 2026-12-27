/**
 * Pure Rigby2D animation-mapping & scaling helpers for `RigbyCharacterView`.
 * Zero Phaser/React imports so `node --test` verifies every contract rule deterministically.
 */
import type { EmoteAnim } from "./anim.ts";
import type { LocomotionState } from "./characterView.ts";
import type { Mood } from "./sprites.ts";

export type RigbyTrackSpec = {
  /** Prioritized animation names to look for on the loaded skeleton. */
  candidates: readonly string[];
  /** Playback speed multiplier (e.g. run reuses walk at 1.45x when no dedicated run exists). */
  timeScale: number;
  /** Whether the track loops. */
  loop: boolean;
};

/**
 * Find the first matching animation name on a Rigby2D skeleton (case-insensitive exact match,
 * then prefix/substring fallback for rigs with custom naming like `walk_cycle` or `emote_wave`).
 */
export function resolveRigbyAnim(available: readonly string[], candidates: readonly string[]): string | null {
  if (!available.length || !candidates.length) return null;
  const lowerMap = new Map<string, string>();
  for (const name of available) lowerMap.set(name.toLowerCase(), name);

  for (const cand of candidates) {
    const exact = lowerMap.get(cand.toLowerCase());
    if (exact) return exact;
  }
  for (const cand of candidates) {
    const needle = cand.toLowerCase();
    const partial = available.find((name) => name.toLowerCase().includes(needle));
    if (partial) return partial;
  }
  return null;
}

/** Map semantic `LocomotionState` to Track 0 candidates & playback speed. */
export function locomotionSpec(state: LocomotionState, inRain: boolean): RigbyTrackSpec {
  switch (state) {
    case "run":
      return { candidates: ["run", "sprint", "walk"], timeScale: 1.35, loop: true };
    case "walk":
      return { candidates: ["walk", "stroll", "run"], timeScale: 1.0, loop: true };
    case "stairs_up":
      return { candidates: ["stairs_up", "climb_up", "walk"], timeScale: 1.1, loop: true };
    case "stairs_down":
      return { candidates: ["stairs_down", "climb_down", "walk"], timeScale: 1.05, loop: true };
    case "idle":
    default:
      return {
        candidates: inRain ? ["rain_shiver", "idle_rain", "idle", "stand", "breath"] : ["idle", "stand", "breath"],
        timeScale: 1.0,
        loop: true,
      };
  }
}

/** Map semantic suspect `Mood` + talking state to Track 1 face/mood candidates. */
export function faceSpec(mood: Mood, talking: boolean): RigbyTrackSpec | null {
  if (talking) {
    return { candidates: ["talk", "speak", `mood_${mood}`, mood], timeScale: 1.0, loop: true };
  }
  if (mood === "idle") return null;
  return { candidates: [`mood_${mood}`, mood], timeScale: 1.0, loop: true };
}

/** Map semantic `EmoteAnim` to Track 2 one-shot emote candidates. */
export function emoteSpec(anim: EmoteAnim): RigbyTrackSpec {
  const map: Record<EmoteAnim, readonly string[]> = {
    wave: ["emote_wave", "wave", "hello", "greet"],
    inspect: ["emote_inspect", "inspect", "look", "search"],
    sus: ["emote_sus", "sus", "squint", "think"],
    point: ["emote_point", "point", "beckon"],
    gasp: ["emote_gasp", "gasp", "shock", "shocked", "jump"],
    idea: ["emote_idea", "idea", "eureka", "cheer"],
    coffee: ["emote_coffee", "coffee", "drink", "sip"],
    cheer: ["emote_cheer", "cheer", "jump", "celebrate", "wave"],
  };
  return { candidates: map[anim], timeScale: 1.0, loop: false };
}

/** Compute uniform skeleton scale so any artist canvas height matches Harbor's target plate height. */
export function fitRigbyScale(localBoundsHeight: number | undefined, targetHeightPx: number): number {
  const h = localBoundsHeight && Number.isFinite(localBoundsHeight) && localBoundsHeight > 1 ? localBoundsHeight : 400;
  return Math.max(0.05, targetHeightPx / h);
}

/** Convert 0..255 room ambient light RGB to 0..1 normalized WebGL tint tuple. */
export function rgbToUnitTint(rgb: [number, number, number]): [number, number, number] {
  return [
    Math.min(1, Math.max(0, rgb[0] / 255)),
    Math.min(1, Math.max(0, rgb[1] / 255)),
    Math.min(1, Math.max(0, rgb[2] / 255)),
  ];
}
