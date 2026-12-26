/**
 * Spritesheet-backed implementation of `CharacterView` for Phaser 4.
 *
 * Encapsulates all sprite-specific rendering details (Phaser `Image`, 2-part contact shadow,
 * spring squash-and-stretch, emote choreographies, idle/mood/rain-shiver life, talking cadence,
 * stair pitch, and room-light tint easing) behind the art-agnostic `CharacterView` contract.
 *
 * When Spine 2D rigs (`spine-phaser-v4`) arrive, `SpineCharacterView implements CharacterView`
 * drops straight into `BuildingScene` via `CharacterViewFactory` without touching gameplay code.
 */
import * as Phaser from "phaser";
import { emoteMotion, idleMotion, isBlinking, stairMotion, talkMotion, type EmoteAnim } from "@/lib/world/anim";
import type { CharacterAnchor, CharacterView, LocomotionState } from "@/lib/world/characterView";
import { FEET, spriteOf, type Spot } from "@/lib/world/geometry";
import type { WorldPerson, WorldPlate } from "@/lib/world/plates";
import { frameOf, hasPose, poseAt, TILE, type Mood, type Pose } from "@/lib/world/sprites";

/** Selected character subtly grows to draw attention. */
const SELECTED_GROWTH = 0.06;
/** Contact shadow proportions relative to character tile size. */
const SHADOW_WIDTH = 0.8;
const SHADOW_CORE = 0.6;
const SHADOW_FLAT = 0.17;
const SHADOW_ALPHA = { rim: 0.3, core: 0.45 };
const SHADOW_COLOUR = 0x06040e;
/** How quickly character ambient tint adapts when entering a new room's light (ms). */
const TINT_MS = 260;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type CharacterViewInit = {
  scene: Phaser.Scene;
  layer: Phaser.GameObjects.Layer;
  plate: WorldPlate;
  person: WorldPerson;
  startAt: Spot;
  initialLight: [number, number, number];
  reduceMotion: boolean;
};

export type CharacterViewFactory = (init: CharacterViewInit) => CharacterView;

export class SpriteCharacterView implements CharacterView {
  readonly id: string;
  readonly height: number;
  readonly behind: boolean;

  private readonly caseId: string;
  private readonly layer: Phaser.GameObjects.Layer;
  private readonly image: Phaser.GameObjects.Image;
  private readonly shadow: { rim: Phaser.GameObjects.Ellipse; core: Phaser.GameObjects.Ellipse };
  private readonly baseScale: number;
  private readonly phase: number;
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
  private lastMood: Mood | null = null;
  private talking = false;
  private selected = false;
  private inRain = false;
  private equippedProp: string | null = null;
  private alpha = 1;

  private grow = 1;
  private pose: Pose | null = null;
  private squash = 0;
  private squashVel = 0;
  private wasWalking = false;
  private prevRunning = false;
  private sprintBraked = false;
  private hopFrom: number | null = null;
  private emoteAnim: { anim: EmoteAnim; from: number } | null = null;
  private tint: [number, number, number];
  private targetLight: [number, number, number];

  constructor(init: CharacterViewInit) {
    const { scene, layer, plate, person, startAt, initialLight, reduceMotion } = init;
    const sprite = spriteOf(plate, person, startAt);
    this.id = person.id;
    this.height = sprite.box.h;
    this.behind = Boolean(person.behind);
    this.caseId = plate.caseId;
    this.layer = layer;
    this.baseScale = sprite.scale;
    this.phase = person.delay * 1000;
    this.reduceMotion = reduceMotion;
    this.mood = person.mood ?? "idle";
    this.feetX = sprite.feet.x;
    this.feetY = sprite.feet.y;
    this.bodyX = sprite.feet.x;
    this.bodyY = sprite.feet.y;
    this.tint = [...initialLight] as [number, number, number];
    this.targetLight = [...initialLight] as [number, number, number];

    // Shadow ellipses are created at 100 px width and scaled each frame so their geometry never rebuilds.
    this.shadow = {
      rim: scene.add.ellipse(sprite.feet.x, sprite.feet.y, 100, 100 * SHADOW_FLAT, SHADOW_COLOUR, SHADOW_ALPHA.rim),
      core: scene.add.ellipse(sprite.feet.x, sprite.feet.y, 100 * SHADOW_CORE, 100 * SHADOW_CORE * SHADOW_FLAT, SHADOW_COLOUR, SHADOW_ALPHA.core),
    };
    this.image = scene.add.image(sprite.feet.x, sprite.feet.y, "cast-0", 0).setOrigin(0.5, FEET).setScale(sprite.scale);

    // Add shadow first, then sprite, so shadow always sits beneath this character's feet inside the layer.
    layer.add([this.shadow.rim, this.shadow.core, this.image]);
  }

  setLocomotion(state: LocomotionState, sinceMs: number | null) {
    this.locomotion = state;
    this.walkingSince = sinceMs;
  }

  setFacing(dir: -1 | 1) {
    this.facing = dir;
  }

  setMood(mood: Mood) {
    this.mood = mood;
  }

  setTalking(isTalking: boolean) {
    this.talking = isTalking;
  }

  setSelected(selected: boolean) {
    this.selected = selected;
  }

  setInRain(inRain: boolean) {
    this.inRain = inRain;
  }

  setEquippedProp(propId: string | null) {
    // Stored cleanly for parity with future Spine slot attachments.
    this.equippedProp = propId;
  }

  playEmote(anim: EmoteAnim, timeMs: number) {
    this.emoteAnim = { anim, from: timeMs };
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
    this.layer.bringToTop(this.image);
  }

  update(timeMs: number, dtMs: number) {
    const isWalking = this.locomotion !== "idle" && this.walkingSince !== null;
    const isRunning = this.locomotion === "run";
    const stairDir: 1 | -1 | 0 = this.locomotion === "stairs_up" ? 1 : this.locomotion === "stairs_down" ? -1 : 0;

    // Moving immediately yields standing emotes so controls stay crisp and responsive.
    if (isWalking && this.emoteAnim) this.emoteAnim = null;

    const activeEmote = this.emoteAnim ? emoteMotion(this.emoteAnim.anim, timeMs - this.emoteAnim.from, this.facing) : null;
    if (this.emoteAnim && !activeEmote) this.emoteAnim = null;

    // Resolve drawn pose (automatically uses future blink/talk/emote frames when present, never breaking current moods).
    const talk = this.talking ? talkMotion(timeMs, this.phase) : null;
    let wantPose: Pose = poseAt(this.mood, isWalking ? timeMs - this.walkingSince! : null, isRunning);
    if (!isWalking) {
      if (activeEmote?.pose && hasPose(this.id, activeEmote.pose, this.caseId)) {
        wantPose = activeEmote.pose;
      } else if (talk?.mouthOpen && hasPose(this.id, "talk", this.caseId)) {
        wantPose = "talk";
      } else if (!activeEmote && this.mood !== "shocked" && isBlinking(timeMs, this.phase) && hasPose(this.id, "blink", this.caseId)) {
        wantPose = "blink";
      }
    }
    if (wantPose !== this.pose) {
      const frame = frameOf(this.id, wantPose, this.caseId);
      if (frame) this.image.setTexture(`cast-${frame.sheet}`, frame.frame);
      this.pose = wantPose;
    }

    // Selection grow & elastic spring impulses (start, stop, sprint-brake recoil, turns).
    const ease = 1 - Math.exp(-dtMs / 90);
    const wantGrow = this.selected ? 1 + SELECTED_GROWTH : 1;
    this.grow += (wantGrow - this.grow) * ease;

    if (isWalking !== this.wasWalking) {
      this.squashVel += isWalking ? 1.55 : this.prevRunning ? -2.4 : -1.85;
      if (!isWalking && this.prevRunning) this.sprintBraked = true;
      this.wasWalking = isWalking;
    }
    this.prevRunning = isWalking && isRunning;

    if (this.facing !== this.lastFacing) {
      this.squashVel -= 1.25;
      this.lastFacing = this.facing;
    }
    const sec = Math.min(dtMs, 50) / 1000;
    this.squashVel += (-260 * this.squash - 18 * this.squashVel) * sec;
    this.squash = clamp(this.squash + this.squashVel * sec, -0.14, 0.14);

    // Layer locomotion / emote / idle / talking / mood-hop motion cleanly.
    let dxPx = 0;
    let lift = 0;
    let lean = 0;
    let motionScaleX = 1;
    let motionScaleY = 1;
    let visualFacing: 1 | -1 = this.facing;

    if (isWalking) {
      const elapsed = timeMs - this.walkingSince!;
      if (stairDir !== 0) {
        const st = stairMotion(stairDir, elapsed, this.facing);
        lift = st.lift * this.height;
        lean = st.lean;
      } else {
        const t = elapsed / 1000;
        const freq = isRunning ? 4.2 : 2.75;
        const arc = Math.abs(Math.sin(t * Math.PI * freq));
        lift = arc * this.height * (isRunning ? 0.052 : 0.036);
        const strideStretch = (arc - 0.5) * (isRunning ? 0.068 : 0.044);
        motionScaleX = 1 - strideStretch * 0.65;
        motionScaleY = 1 + strideStretch;
        lean = Math.sin(t * Math.PI * freq) * (isRunning ? 0.048 : 0.034) + this.facing * (isRunning ? 0.068 : 0.036);
      }
    } else if (activeEmote) {
      dxPx = activeEmote.dx * this.height;
      lift = activeEmote.lift * this.height;
      lean = activeEmote.lean;
      motionScaleX = activeEmote.scaleX;
      motionScaleY = activeEmote.scaleY;
      if (activeEmote.flip) visualFacing = (this.facing * -1) as 1 | -1;
    } else {
      const idle = idleMotion(this.id, timeMs, this.phase, this.mood, this.inRain);
      dxPx = idle.dx * this.height;
      lift = idle.lift * this.height;
      lean = idle.lean;
      motionScaleX = idle.scaleX;
      motionScaleY = idle.scaleY;
    }

    if (talk && !activeEmote) {
      lift += talk.lift * this.height;
      lean += talk.lean;
    }

    if (this.mood !== this.lastMood) {
      if (this.lastMood !== null && (this.mood === "shocked" || this.mood === "cracked" || this.mood === "nervous") && !activeEmote) {
        this.hopFrom = timeMs;
        this.squashVel += 2.2;
      }
      this.lastMood = this.mood;
    }
    if (this.hopFrom !== null) {
      const k = (timeMs - this.hopFrom) / 460;
      if (k >= 1) {
        this.hopFrom = null;
        this.squashVel -= 2.1;
      } else if (!activeEmote) {
        lift += Math.sin(k * Math.PI) * this.height * 0.095;
      }
    }

    const springX = this.reduceMotion ? 1 : 1 - this.squash * 0.65;
    const springY = this.reduceMotion ? 1 : 1 + this.squash;
    if (this.reduceMotion) {
      dxPx = 0;
      lift = 0;
      lean = 0;
      motionScaleX = 1;
      motionScaleY = 1;
      visualFacing = this.facing;
    }

    this.bodyX = this.feetX + dxPx;
    this.bodyY = this.feetY - lift;

    this.image.setFlipX(visualFacing < 0);
    this.image.setPosition(this.bodyX, this.bodyY);
    this.image.setRotation(lean);
    this.image.setScale(this.baseScale * this.grow * motionScaleX * springX, this.baseScale * this.grow * motionScaleY * springY);
    this.image.setAlpha(this.alpha);

    // Keep contact shadow planted on the floor, shrinking & softening cleanly as the character lifts off the ground.
    const footUp = wantPose === "walk-b" || wantPose === "walk-c";
    const airFactor = clamp(1 - (lift / Math.max(1, this.height)) * 2.1, 0.58, 1);
    const shadowW = this.height * (TILE.w / TILE.h) * SHADOW_WIDTH * this.grow * (footUp ? 0.9 : 1) * airFactor;
    const shadowFade = (footUp ? 0.8 : 1) * airFactor * this.alpha;
    for (const part of [this.shadow.rim, this.shadow.core]) {
      part.setPosition(this.feetX + dxPx, this.feetY - this.height * 0.01).setScale(shadowW / 100);
    }
    this.shadow.rim.setAlpha(SHADOW_ALPHA.rim * shadowFade);
    this.shadow.core.setAlpha(SHADOW_ALPHA.core * shadowFade);

    // Smooth room light ambient tinting.
    const tintEase = 1 - Math.exp(-dtMs / TINT_MS);
    this.tint = this.tint.map((c, idx) => c + (this.targetLight[idx] - c) * tintEase) as [number, number, number];
    this.image.setTint((Math.round(this.tint[0]) << 16) | (Math.round(this.tint[1]) << 8) | Math.round(this.tint[2]));
  }

  getAnchor(): CharacterAnchor {
    return {
      feetX: this.shadow.core.x,
      feetY: this.feetY,
      bodyX: this.bodyX,
      bodyY: this.bodyY,
      headX: this.bodyX,
      headY: this.bodyY - this.height * 0.92,
      width: this.image.displayWidth,
      height: this.height,
    };
  }

  /** Expose currently equipped prop id (useful for debugging / Spine parity tests). */
  getEquippedProp(): string | null {
    return this.equippedProp;
  }

  destroy() {
    this.image.destroy();
    this.shadow.rim.destroy();
    this.shadow.core.destroy();
  }
}

export const createSpriteCharacterView: CharacterViewFactory = (init) => new SpriteCharacterView(init);
