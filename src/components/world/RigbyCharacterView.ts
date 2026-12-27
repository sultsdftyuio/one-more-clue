/**
 * Rigby2D-backed implementation of `CharacterView` for Phaser 4 WebGL.
 *
 * Plugs Rigby2D 0.6.2 binary `.skel` / `.json` + `.atlas` skeletons directly into the exact
 * same `CharacterView` contract used by `SpriteCharacterView` — keeping game rules, steering,
 * Rewind ghosts, 10-band Phaser 4 `Layer` depth sorting (occluders), and multiplayer sync 100%
 * untouched.
 *
 * Track mapping:
 *   - Track 0 -> Locomotion (`idle`, `walk`, `run`, `stairs_up`, `stairs_down`, `rain_shiver`)
 *   - Track 1 -> Face & Mood (`talk`, `mood_nervous`, `mood_smug`, `mood_shocked`, `mood_cracked`)
 *   - Track 2 -> Emotes (`wave`, `inspect`, `sus`, `point`, `gasp`, `idea`, `coffee`, `cheer`)
 *   - Skin / Slots -> `skin` + `setEquippedProp`
 */
import * as Phaser from "phaser";
import { emoteMotion, type EmoteAnim } from "@/lib/world/anim";
import type { CharacterAnchor, CharacterView, LocomotionState } from "@/lib/world/characterView";
import { spriteOf } from "@/lib/world/geometry";
import { emoteSpec, faceSpec, fitRigbyScale, locomotionSpec, resolveRigbyAnim, rgbToUnitTint } from "@/lib/world/rigbyView";
import { TILE, type Mood } from "@/lib/world/sprites";
import { rigbyPhaser, type RigbySkeleton } from "@/lib/world/vendor/rigby2d-phaser-0.6.2.mjs";
import { createSpriteCharacterView, type CharacterViewFactory, type CharacterViewInit } from "./SpriteCharacterView";

const SELECTED_GROWTH = 0.06;
const SHADOW_WIDTH = 0.72;
const SHADOW_CORE = 0.58;
const SHADOW_FLAT = 0.17;
const SHADOW_ALPHA = { rim: 0.3, core: 0.45 };
const SHADOW_COLOUR = 0x06040e;
const TINT_MS = 260;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type RigbyCharacterConfig = {
  /** Cache key passed to `this.load.rigby(key, skelUrl, atlasUrl)`. */
  key: string;
  /** Optional Rigby2D skin name (e.g. `"mei"` on a shared detective skeleton). */
  skin?: string | null;
  /** Optional scale multiplier on top of auto-fitted plate height (default `1`). */
  scaleAdjust?: number;
  /** Optional bone name for head anchor tracking (defaults to searching `/head/i`). */
  headBone?: string;
  /** Optional slot name used for `setEquippedProp` (default `"prop_paw"`). */
  propSlot?: string;
  /** Whether the drawn rig faces left by default (default `false` = faces right). */
  facesLeftByDefault?: boolean;
};

/** Ensure Rigby2D's Phaser 4 plugin class is created once for our Phaser namespace. */
let cachedRigbyBundle: ReturnType<typeof rigbyPhaser> | null = null;
export function getRigbyPhaser() {
  if (!cachedRigbyBundle) cachedRigbyBundle = rigbyPhaser(Phaser);
  return cachedRigbyBundle;
}

export class RigbyCharacterView implements CharacterView {
  readonly id: string;
  readonly height: number;
  readonly behind: boolean;

  private readonly layer: Phaser.GameObjects.Layer;
  private readonly rig: RigbySkeleton;
  private readonly shadow: { rim: Phaser.GameObjects.Ellipse; core: Phaser.GameObjects.Ellipse };
  private readonly baseScale: number;
  private readonly headBoneName: string | null;
  private readonly propSlotName: string;
  private readonly facesLeftByDefault: boolean;
  private readonly reduceMotion: boolean;

  private feetX: number;
  private feetY: number;
  private bodyX: number;
  private bodyY: number;
  private locomotion: LocomotionState = "idle";
  private walkingSince: number | null = null;
  private facing: 1 | -1 = 1;
  private lastFacing: 1 | -1 = 1;
  private mood: Mood;
  private talking = false;
  private selected = false;
  private inRain = false;
  private equippedProp: string | null = null;
  private alpha = 1;

  private activeTrack0: string | null = null;
  private activeTrack1: string | null = null;
  private grow = 1;
  private squash = 0;
  private squashVel = 0;
  private wasWalking = false;
  private prevRunning = false;
  private sprintBraked = false;
  private hopFrom: number | null = null;
  private emoteAnim: { anim: EmoteAnim; from: number; hasRigAnim: boolean } | null = null;
  private tint: [number, number, number];
  private targetLight: [number, number, number];

  constructor(init: CharacterViewInit, config: RigbyCharacterConfig) {
    const { scene, layer, plate, person, startAt, initialLight, reduceMotion } = init;
    const sprite = spriteOf(plate, person, startAt);
    this.id = person.id;
    this.height = sprite.box.h;
    this.behind = Boolean(person.behind);
    this.layer = layer;
    this.reduceMotion = reduceMotion;
    this.mood = person.mood ?? "idle";
    this.feetX = sprite.feet.x;
    this.feetY = sprite.feet.y;
    this.bodyX = sprite.feet.x;
    this.bodyY = sprite.feet.y;
    this.tint = [...initialLight] as [number, number, number];
    this.targetLight = [...initialLight] as [number, number, number];
    this.propSlotName = config.propSlot ?? "prop_paw";
    this.facesLeftByDefault = Boolean(config.facesLeftByDefault);

    // Create contact shadow first so it always sits under the Rigby2D skeleton in this Layer.
    this.shadow = {
      rim: scene.add.ellipse(sprite.feet.x, sprite.feet.y, 100, 100 * SHADOW_FLAT, SHADOW_COLOUR, SHADOW_ALPHA.rim),
      core: scene.add.ellipse(sprite.feet.x, sprite.feet.y, 100 * SHADOW_CORE, 100 * SHADOW_CORE * SHADOW_FLAT, SHADOW_COLOUR, SHADOW_ALPHA.core),
    };

    const { RigbySkeleton } = getRigbyPhaser();
    const rig = new RigbySkeleton(scene, sprite.feet.x, sprite.feet.y, config.key);
    const rigObj = rig as unknown as Phaser.GameObjects.GameObject;
    scene.add.existing(rigObj);
    if (config.skin && rig.skinNames.includes(config.skin)) {
      rig.setSkin(config.skin);
    }

    // Fit artist skeleton height cleanly to Harbor's calibrated character height (352px / 377px).
    this.baseScale = fitRigbyScale(rig.localBounds?.height, this.height * 0.92) * (config.scaleAdjust ?? 1);
    rig.setScale(this.baseScale);
    const [tr, tg, tb] = rgbToUnitTint(this.tint);
    rig.setTintRGB(tr, tg, tb);
    this.rig = rig;

    this.headBoneName =
      config.headBone ??
      rig.skeleton.bones.find((b) => /head/i.test(b.name))?.name ??
      null;

    // Place shadow + skeleton inside the exact Phaser 4 render Layer (charactersBack or charactersFront).
    layer.add([this.shadow.rim, this.shadow.core, rigObj]);

    // Kick off initial idle animation cleanly (offset by person.delay so crowds don't breathe in unison).
    this.syncTrack0(true);
    if (person.delay > 0) {
      this.rig.state.update(this.rig.skeleton, person.delay);
      this.rig.state.apply(this.rig.skeleton, this.rig.pose);
    }
  }

  private syncTrack0(immediate = false) {
    const spec = locomotionSpec(this.locomotion, this.inRain);
    const animName = resolveRigbyAnim(this.rig.animationNames, spec.candidates) ?? this.rig.animationNames[0] ?? null;
    this.rig.timeScale = this.reduceMotion ? 0 : spec.timeScale;
    if (animName && animName !== this.activeTrack0) {
      this.rig.state.setAnimation(this.rig.skeleton, 0, animName, spec.loop, immediate ? 0 : 0.14);
      this.activeTrack0 = animName;
    }
  }

  private syncTrack1() {
    const spec = faceSpec(this.mood, this.talking);
    const animName = spec ? resolveRigbyAnim(this.rig.animationNames, spec.candidates) : null;
    if (animName === this.activeTrack1) return;
    if (!animName) {
      this.rig.state.clearTrack(1);
      this.activeTrack1 = null;
      return;
    }
    this.rig.state.setAnimation(this.rig.skeleton, 1, animName, spec!.loop, 0.12);
    this.activeTrack1 = animName;
  }

  setLocomotion(state: LocomotionState, sinceMs: number | null) {
    const changed = state !== this.locomotion;
    this.locomotion = state;
    this.walkingSince = sinceMs;
    if (changed) this.syncTrack0();
  }

  setFacing(dir: -1 | 1) {
    this.facing = dir;
  }

  setMood(mood: Mood) {
    if (mood === this.mood) return;
    this.mood = mood;
    this.syncTrack1();
  }

  setTalking(isTalking: boolean) {
    if (isTalking === this.talking) return;
    this.talking = isTalking;
    this.syncTrack1();
  }

  setSelected(selected: boolean) {
    this.selected = selected;
  }

  setInRain(inRain: boolean) {
    if (inRain === this.inRain) return;
    this.inRain = inRain;
    if (this.locomotion === "idle") this.syncTrack0();
  }

  setEquippedProp(propId: string | null) {
    this.equippedProp = propId;
    const slot = this.rig.skeleton.slots.find((s) => s.name === this.propSlotName);
    if (slot) slot.attachment = propId;
  }

  playEmote(anim: EmoteAnim, timeMs: number) {
    const spec = emoteSpec(anim);
    const rigAnim = resolveRigbyAnim(this.rig.animationNames, spec.candidates);
    const hasRigAnim = Boolean(rigAnim);
    if (rigAnim) {
      this.rig.state.setAnimation(this.rig.skeleton, 2, rigAnim, false, 0.1);
    }
    this.emoteAnim = { anim, from: timeMs, hasRigAnim };
  }

  triggerHop(timeMs: number) {
    if (!this.emoteAnim) this.hopFrom = timeMs;
  }

  setFloorPosition(feetX: number, feetY: number) {
    this.feetX = feetX;
    this.feetY = feetY;
  }

  setRoomLight(rgb: [number, number, number]) {
    this.targetLight = rgb;
  }

  setAlpha(alpha: number) {
    this.alpha = alpha;
  }

  isPlayingEmote(): boolean {
    return this.emoteAnim !== null;
  }

  consumeSprintBrake(): boolean {
    const braked = this.sprintBraked;
    this.sprintBraked = false;
    return braked;
  }

  bringToFront() {
    this.layer.bringToTop(this.shadow.rim);
    this.layer.bringToTop(this.shadow.core);
    this.layer.bringToTop(this.rig as unknown as Phaser.GameObjects.GameObject);
  }

  /** Expose the underlying RigbySkeleton for debug/QA inspection or direct bone queries. */
  getSkeleton(): RigbySkeleton {
    return this.rig;
  }

  getEquippedProp(): string | null {
    return this.equippedProp;
  }

  update(timeMs: number, dtMs: number) {
    const isWalking = this.locomotion !== "idle" && this.walkingSince !== null;
    const isRunning = this.locomotion === "run";

    if (isWalking && this.emoteAnim) {
      this.rig.state.clearTrack(2);
      this.emoteAnim = null;
    }

    const activeEmote = this.emoteAnim ? emoteMotion(this.emoteAnim.anim, timeMs - this.emoteAnim.from, this.facing) : null;
    if (this.emoteAnim && !activeEmote) {
      this.rig.state.clearTrack(2);
      this.emoteAnim = null;
    }

    const ease = 1 - Math.exp(-dtMs / 90);
    const wantGrow = this.selected ? 1 + SELECTED_GROWTH : 1;
    this.grow += (wantGrow - this.grow) * ease;

    if (isWalking !== this.wasWalking) {
      this.squashVel += isWalking ? 0.9 : this.prevRunning ? -1.5 : -1.0;
      if (!isWalking && this.prevRunning) this.sprintBraked = true;
      this.wasWalking = isWalking;
    }
    this.prevRunning = isWalking && isRunning;

    if (this.facing !== this.lastFacing) {
      this.squashVel -= 0.75;
      this.lastFacing = this.facing;
    }
    const sec = Math.min(dtMs, 40) / 1000;
    this.squashVel += (-240 * this.squash - 24 * this.squashVel) * sec;
    this.squash = clamp(this.squash + this.squashVel * sec, -0.08, 0.08);

    let dxPx = 0;
    let lift = 0;
    let lean = 0;
    let visualFacing: 1 | -1 = this.facing;

    // When a rig lacks a dedicated emote clip, apply our crisp procedural emote body choreography cleanly!
    if (activeEmote && !this.emoteAnim?.hasRigAnim && !this.reduceMotion) {
      dxPx = activeEmote.dx * this.height;
      lift = activeEmote.lift * this.height;
      lean = activeEmote.lean;
      if (activeEmote.flip) visualFacing = (this.facing * -1) as 1 | -1;
    }

    if (this.hopFrom !== null) {
      const k = (timeMs - this.hopFrom) / 460;
      if (k >= 1) {
        this.hopFrom = null;
        this.squashVel -= 1.6;
      } else if (!activeEmote && !this.reduceMotion) {
        lift += Math.sin(k * Math.PI) * this.height * 0.08;
      }
    }

    const springX = this.reduceMotion ? 1 : 1 - this.squash * 0.55;
    const springY = this.reduceMotion ? 1 : 1 + this.squash;

    this.bodyX = this.feetX + dxPx;
    this.bodyY = this.feetY - lift;

    this.rig.flipX = this.facesLeftByDefault ? visualFacing > 0 : visualFacing < 0;
    this.rig.setPosition(this.bodyX, this.bodyY);
    this.rig.setRotation(lean);
    this.rig.setScale(this.baseScale * this.grow * springX, this.baseScale * this.grow * springY);
    this.rig.setAlpha(this.alpha);

    // Planted contact shadow
    const airFactor = clamp(1 - (lift / Math.max(1, this.height)) * 2.1, 0.58, 1);
    const shadowW = this.height * (TILE.w / TILE.h) * SHADOW_WIDTH * this.grow * airFactor;
    const shadowFade = airFactor * this.alpha;
    for (const part of [this.shadow.rim, this.shadow.core]) {
      part.setPosition(this.feetX + dxPx, this.feetY - this.height * 0.01).setScale(shadowW / 100);
    }
    this.shadow.rim.setAlpha(SHADOW_ALPHA.rim * shadowFade);
    this.shadow.core.setAlpha(SHADOW_ALPHA.core * shadowFade);

    // Smooth room light ambient tinting (0..1 RGB)
    const tintEase = 1 - Math.exp(-dtMs / TINT_MS);
    this.tint = this.tint.map((c, idx) => c + (this.targetLight[idx] - c) * tintEase) as [number, number, number];
    const [tr, tg, tb] = rgbToUnitTint(this.tint);
    this.rig.setTintRGB(tr, tg, tb);
  }

  getAnchor(): CharacterAnchor {
    const headBone = this.headBoneName ? this.rig.boneWorld(this.headBoneName) : null;
    return {
      feetX: this.shadow.core.x,
      feetY: this.feetY,
      bodyX: this.bodyX,
      bodyY: this.bodyY,
      headX: headBone ? headBone.x : this.bodyX,
      headY: headBone ? headBone.y - this.height * 0.16 : this.bodyY - this.height * 0.92,
      width: (this.rig.localBounds?.width ?? 160) * this.baseScale * this.grow,
      height: this.height,
    };
  }

  destroy() {
    this.rig.destroy();
    this.shadow.rim.destroy();
    this.shadow.core.destroy();
  }
}

/**
 * Create a hybrid `CharacterViewFactory`: any character id present in `rigs` renders via
 * `RigbyCharacterView`; every other character seamlessly falls back to `SpriteCharacterView`.
 * This lets you swap Harbor characters to Rigby2D one by one with zero disruption!
 */
export function createRigbyCharacterViewFactory(rigs: Record<string, RigbyCharacterConfig>): CharacterViewFactory {
  return (init: CharacterViewInit) => {
    const cfg = rigs[init.person.id];
    if (cfg) return new RigbyCharacterView(init, cfg);
    return createSpriteCharacterView(init);
  };
}
