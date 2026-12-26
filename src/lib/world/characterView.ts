/**
 * Art-agnostic character rendering contract & strict world layer ordering.
 *
 * Game simulation, multiplayer sync, and the Phaser scene only issue semantic commands
 * through `CharacterView` — never touching raw sprite frames or Spine bone APIs directly.
 *
 * Today `SpriteCharacterView` renders placeholder spritesheets with full procedural motion.
 * When Spine 2D rigs (`spine-phaser-v4`) arrive, `SpineCharacterView implements CharacterView`
 * maps:
 *   - Track 0 -> `setLocomotion` (`idle`, `walk`, `run`, `stairs_up`, `stairs_down`)
 *   - Track 1 -> `setMood` + `setTalking` + blink loop
 *   - Track 2 -> `playEmote` (upper-body gestures & reactions)
 *   - Slots   -> `setEquippedProp`
 * with zero changes to game logic or scene orchestration.
 *
 * Pure TypeScript (no Phaser/React imports) so `node --test` verifies every contract helper.
 */
import type { EmoteAnim } from "./anim.ts";
import type { Mood } from "./sprites.ts";

export type LocomotionState = "idle" | "walk" | "run" | "stairs_up" | "stairs_down";

/** Semantic world-space anchor points reported by any character renderer (sprite or Spine rig). */
export type CharacterAnchor = {
  /** Planted floor point horizontally aligned with the character's center (plate px). */
  feetX: number;
  feetY: number;
  /** Visual body center/feet after jump lift (plate px). */
  bodyX: number;
  bodyY: number;
  /** Top-of-head anchor for bubbles, camera framing, and particles (plate px). */
  headX: number;
  headY: number;
  /** Current rendered width and reference standing height (plate px). */
  width: number;
  height: number;
};

/** Decoupled character presentation adapter implemented by `SpriteCharacterView` (and future `SpineCharacterView`). */
export interface CharacterView {
  readonly id: string;
  /** Reference standing height in plate px (stable during jumps/breathing for smooth camera follow). */
  readonly height: number;
  /** True when this character stands behind waist-height furniture occluders (e.g. behind a counter). */
  readonly behind: boolean;

  setLocomotion(state: LocomotionState, sinceMs: number | null): void;
  setFacing(dir: -1 | 1): void;
  setMood(mood: Mood): void;
  setTalking(isTalking: boolean): void;
  setSelected(selected: boolean): void;
  setInRain(inRain: boolean): void;
  /** Future Spine attachment slot hook (e.g. "umbrella", "mug", "magnifying_glass", or null). */
  setEquippedProp(propId: string | null): void;
  /** Play a choreographed emote movement / Track 2 animation. */
  playEmote(anim: EmoteAnim, timeMs: number): void;
  /** Trigger a short startled/celebratory hop (for clue finds or mood shocks when no emote is active). */
  triggerHop(timeMs: number): void;
  /** Set grounded floor coordinates in plate pixels. */
  setFloorPosition(feetX: number, feetY: number): void;
  /** Target room ambient light colour `[r, g, b]` (0..255), eased smoothly over time. */
  setRoomLight(rgb: [number, number, number]): void;
  /** Overall visibility alpha (e.g. 0 while living cast hides during Rewind). */
  setAlpha(alpha: number): void;
  /** True while an emote choreography is actively playing. */
  isPlayingEmote(): boolean;
  /** True if the character just braked to a stop from a sprint on the latest frame. */
  consumeSprintBrake(): boolean;
  /** Raise this character above sibling characters inside its own render layer. */
  bringToFront(): void;
  /** Advance animation state by one frame. */
  update(timeMs: number, dtMs: number): void;
  /** Read current semantic anchor points for camera, floor rings, and particles. */
  getAnchor(): CharacterAnchor;
  /** Release all underlying Phaser / Spine display objects. */
  destroy(): void;
}

/** Semantic back-to-front render band names for Phaser 4 `Layer` depth sorting. */
export type WorldLayerName =
  | "backdrop"
  | "interiors"
  | "ambience"
  | "markers"
  | "charactersBack"
  | "occluders"
  | "charactersFront"
  | "ghosts"
  | "facades"
  | "fx";

/** Strict monotonically increasing depth table for Phaser 4 world layers. */
export const LAYER_DEPTH: Record<WorldLayerName, number> = {
  backdrop: 10,
  interiors: 20,
  ambience: 30,
  markers: 35,
  charactersBack: 40,
  occluders: 50,
  charactersFront: 60,
  ghosts: 65,
  facades: 70,
  fx: 80,
};

export const WORLD_LAYER_ORDER: WorldLayerName[] = [
  "backdrop",
  "interiors",
  "ambience",
  "markers",
  "charactersBack",
  "occluders",
  "charactersFront",
  "ghosts",
  "facades",
  "fx",
];

/** Pure helper mapping movement flags to the semantic `LocomotionState`. */
export function locomotionFor(isWalking: boolean, running: boolean, stairDir: 1 | -1 | 0): LocomotionState {
  if (!isWalking) return "idle";
  if (stairDir > 0) return "stairs_up";
  if (stairDir < 0) return "stairs_down";
  return running ? "run" : "walk";
}

/** Smoothly ease a cutaway building facade's opacity toward open (`0`) or closed (`1`). */
export function stepFacadeAlpha(current: number, open: boolean, dtMs: number, fadeMs = 220): number {
  const target = open ? 0 : 1;
  if (Math.abs(current - target) < 0.004) return target;
  const k = 1 - Math.exp(-Math.max(0, dtMs) / Math.max(1, fadeMs));
  return current + (target - current) * k;
}
