/**
 * The Phaser side of the world screen (W0.3): the painted building, its people and the camera.
 * Only ever loaded in the browser, through a dynamic import in WorldCanvas, so Phaser stays out of
 * every other page and out of server rendering.
 *
 * The camera's numbers live in the shared store (src/lib/world/store.ts) in CSS px; this scene
 * draws them at the canvas's pixel density, which is the screen's capped at `maxDpr`.
 */
import * as Phaser from "phaser";
import { play } from "@/components/game/audio/sound";
import {
  clampCamera,
  closeUpOn,
  easeCamera,
  glide,
  isZoomedOut,
  onRoom,
  panBy,
  pinchSettle,
  screenToPlate,
  swipeTarget,
  wholeBuilding,
  zoomAt,
  zoomRange,
  type Camera,
  type Viewport,
  type ZoomRange,
} from "@/lib/world/camera";
import { drawOrder, FEET, lightAt, outlineBox, personAt, roomAt, spriteOf, toPlate, type Spot } from "@/lib/world/geometry";
import { floorSpan, stairsFrom } from "@/lib/world/steer";
import { Gestures, type GestureEvent } from "@/lib/world/gestures";
import type { WorldPerson, WorldPlate } from "@/lib/world/plates";
import { animForEmote, type EmoteAnim } from "@/lib/world/anim";
import { locomotionFor, type CharacterView } from "@/lib/world/characterView";
import { frameOf, RUN_CM_PER_S, SHEET_GAP, TILE, WALK_CM_PER_S } from "@/lib/world/sprites";
import type { CameraTarget, WorldStore } from "@/lib/world/store";
import { Ambience } from "./ambience";
import { createWorldLayers, FacadeRevealController, type WorldRenderLayers } from "./layers";
import { createSpriteCharacterView, type CharacterViewFactory } from "./SpriteCharacterView";
import { ghostsAt, type Ghost } from "@/lib/world/rewind";

/** Where the case's pictures are served from (see assets.ts). */
/** `plates` are the plate's tiles, left to right, as `WorldPlate.tiles` places them. */
export type WorldArt = { plates: string[]; plateMap: string; sheets: string[]; occluders: Record<string, string> };

export type WorldOptions = {
  store: WorldStore;
  plate: WorldPlate;
  art: WorldArt;
  /** The highest pixel density to draw at. Dense phones draw at 2x: the plate holds 2 px per cm, so more only costs speed. */
  maxDpr: number;
  /** Swappable character renderer factory (defaults to `createSpriteCharacterView`; future Spine rigs pass `createSpineCharacterView`). */
  createCharacterView?: CharacterViewFactory;
};

/** Below this many canvas pixels per plate pixel the small, mipmapped copy of the plate is drawn instead; the two cross-fade. */
const MAP_FROM = 0.45;
const MAP_TO = 0.6;
/** How much bigger a tap target is than the art, in CSS px. */
const TAP_SLACK = 14;
/** Mouse wheel zoom speed. */
const WHEEL = 0.0015;
/** The rewind's blue-grey over the painted building. */
const REWIND_TINT = 0x6a7aae;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Simulation state for someone in the building. All rendering (sprites, shadows, squash/stretch,
 * emote choreography, or future Spine 2D skeletons) lives behind `view: CharacterView`.
 */
type Person = {
  id: string;
  def: WorldPerson;
  view: CharacterView;
  at: Spot;
  target: number | null;
  /** The rest of a walk that leaves the floor (the stairs), point by point, when taking one. */
  route: [number, number][] | null;
  walkingSince: number | null;
  running: boolean;
  facing: 1 | -1;
  /** Direction of an active stair climb (+1 up, -1 down, 0 flat). */
  stairDir: 1 | -1 | 0;
  /** Smooth horizontal velocity (cm/s) for crisp acceleration & braking under keyboard steering. */
  vx: number;
  /** When they next glance the other way while standing (scene time, ms). */
  glanceAt: number;
  /** Next time an idle suspect gently paces to another spot inside their own room (ms). */
  paceAt: number;
  /** Last time a footstep dust puff spawned while walking/sprinting (ms). */
  lastPuffAt: number;
};

type DustPuff = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; color: number; gravity?: number };
type Sparkle = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; color: number };

const rgb = (c: number): [number, number, number] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

class BuildingScene extends Phaser.Scene {
  private readonly options: WorldOptions;
  private readonly dpr: () => number;
  private readonly gestures = new Gestures();
  private view: Viewport = { w: 1, h: 1 };
  private range: ZoomRange = { min: 1, max: 1, closeUp: 1 };
  private cam: Camera = { x: 0, y: 0, zoom: 1 };
  private goal: Camera | null = null;
  private fling = { vx: 0, vy: 0 };
  /** Whoever the camera keeps in the middle of the close-up, until a finger, the wheel or another target takes over. */
  private following: string | null = null;
  /** A pinch happened since the fingers last all came up. */
  private pinched = false;
  /** Strict Phaser 4 back-to-front render bands (ready for Spine rigs, cutaway facades, and Filters). */
  private layers: WorldRenderLayers | null = null;
  private readonly facades = new FacadeRevealController();
  /** The plate's tiles, left to right; empty until the scene is made. */
  private plateImages: Phaser.GameObjects.Image[] = [];
  private mapImage: Phaser.GameObjects.Image | null = null;
  /** Set when the GPU can't hold the full plate, so the small copy is always drawn. */
  private mapOnly = false;
  private people: Person[] = [];
  /** Reduced motion: people keep still apart from walking and their moods. */
  private readonly reduceMotion = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  private ambience: Ambience | null = null;
  /** Someone was put somewhere without walking, so the store's positions need refreshing. */
  private placed = false;
  /** The furniture cut-outs, so the rewind can tint them with the plate. */
  private occluderImages: Phaser.GameObjects.Image[] = [];
  /** The rewind (W4.2): whether the world is showing the night, the ghosts' sprites and what they were drawn from. */
  private rewinding = false;
  private ghostSprites: { image: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Ellipse }[] = [];
  private ghostKey = "";
  private glow: Phaser.GameObjects.Ellipse | null = null;
  /** A gold ring on the floor under your own detective, so you always know which one is you. */
  private mineRing: Phaser.GameObjects.Ellipse | null = null;
  /** Footstep dust puffs and discovery/emote sparkles drawn right in the world. */
  private fxLayer: Phaser.GameObjects.Graphics | null = null;
  private dust: DustPuff[] = [];
  private sparkles: Sparkle[] = [];
  private seenBursts = new Set<string>();
  private seenEmotes = new Set<string>();
  /** Smooth horizontal camera look-ahead in plate px while steering your detective. */
  private lookAhead = 0;
  private frames: number[] = [];
  private statsAt = 0;

  constructor(options: WorldOptions, dpr: () => number) {
    super("building");
    this.options = options;
    this.dpr = dpr;
  }

  preload() {
    const { art, plate, store } = this.options;
    art.plates.forEach((src, i) => this.load.image(`plate-${i}`, src));
    this.load.image("plate-map", art.plateMap);
    for (let i = 0; i < art.sheets.length; i++) {
      this.load.spritesheet(`cast-${i}`, art.sheets[i], { frameWidth: TILE.w, frameHeight: TILE.h, margin: SHEET_GAP, spacing: SHEET_GAP });
    }
    for (const o of plate.occluders) this.load.image(`occluder-${o.id}`, art.occluders[o.id]);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => store.getState().setStatus({ progress }));
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () =>
      store.getState().setStatus({ stage: "failed", error: "The building's pictures didn't load. Check your connection and reload." }),
    );
  }

  create() {
    const { plate, store } = this.options;
    const renderer = this.game.renderer;
    const webgl = renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer;
    this.mapOnly = webgl && renderer.getMaxTextureSize() < Math.max(...plate.tiles.map((t) => t.w), plate.size.h);

    // Build strict Phaser 4 back-to-front render bands:
    // backdrop -> interiors -> ambience -> markers -> charactersBack -> occluders -> charactersFront -> ghosts -> facades -> fx
    const layers = createWorldLayers(this);
    this.layers = layers;

    this.mapImage = this.add.image(0, 0, "plate-map").setOrigin(0).setDisplaySize(plate.size.w, plate.size.h);
    this.plateImages = plate.tiles.map((t, i) => this.add.image(t.x, 0, `plate-${i}`).setOrigin(0).setVisible(!this.mapOnly));
    layers.interiors.add([this.mapImage, ...this.plateImages]);

    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.ambience = new Ambience(this, plate, Boolean(reduced), layers.ambience);

    this.glow = this.add.ellipse(0, 0, 10, 10, 0xffe6a7, 0.32).setVisible(false);
    this.mineRing = this.add.ellipse(0, 0, 10, 10, 0xf2b33d, 0.22).setStrokeStyle(5, 0xf2b33d, 0.95).setVisible(false);
    layers.markers.add([this.glow, this.mineRing]);

    for (const o of plate.occluders) {
      const box = outlineBox(plate, o.outline);
      const img = this.add.image(box.x, box.y, `occluder-${o.id}`).setOrigin(0).setDisplaySize(box.w, box.h);
      this.occluderImages.push(img);
      layers.occluders.add(img);
    }

    const createView = this.options.createCharacterView ?? createSpriteCharacterView;
    const savedPos = store.getState().positions;
    for (const person of drawOrder(plate)) {
      const startAt = savedPos[person.id] ?? { x: person.x, z: person.z };
      const light = rgb(lightAt(plate, startAt.x, startAt.z));
      const charLayer = person.behind ? layers.charactersBack : layers.charactersFront;
      const view = createView({
        scene: this,
        layer: charLayer,
        plate,
        person,
        startAt,
        initialLight: light,
        reduceMotion: this.reduceMotion,
      });
      this.people.push({
        id: person.id,
        def: person,
        view,
        at: startAt,
        target: null,
        route: null,
        walkingSince: null,
        running: false,
        facing: 1,
        stairDir: 0,
        vx: 0,
        glanceAt: 4000 + Math.random() * 6000,
        paceAt: 5000 + Math.random() * 7000,
        lastPuffAt: 0,
      });
    }

    this.fxLayer = this.add.graphics();
    layers.fx.add(this.fxLayer);

    this.measure();
    this.cam = wholeBuilding(this.view, plate);
    store.getState().setStatus({ stage: "ready", progress: 1, renderer: webgl ? "WebGL" : "Canvas", dpr: this.dpr() });
  }

  /** The canvas changed size or density: keep looking at the same place, at the same zoom if it still fits. */
  resized() {
    if (!this.plateImages.length) return;
    this.cameras.main?.setSize(this.scale.width, this.scale.height);
    const wasWhole = this.cam.zoom <= this.range.min * 1.001;
    this.measure();
    this.cam = clampCamera(wasWhole ? { ...this.cam, zoom: this.range.min } : this.cam, this.view, this.options.plate, this.range);
    if (this.goal) this.goal = clampCamera(this.goal, this.view, this.options.plate, this.range);
  }

  update(time: number) {
    const { store, plate } = this.options;
    const state = store.getState();
    // Phaser's own delta is smoothed; cap at 50 ms so tab switches or frame hiccups never teleport characters.
    const dt = Math.min(this.game.loop.rawDelta, 50);

    // 1. Simulate movement & character animations FIRST so the camera tracks this exact frame (zero 1-frame lag!).
    this.updateRewind(state);
    if (!this.rewinding) this.ambience?.update(time, dt);
    if (this.rewinding) {
      this.ghostSprites.forEach((g, i) => {
        if (!g.image.visible) return;
        const wobble = this.reduceMotion ? 1 : 0.86 + 0.14 * Math.sin(time / 70 + i * 1.7) * Math.sin(time / 330 + i);
        g.image.setAlpha((g.image.getData("alpha") ?? 0.9) * wobble);
        g.glow.setAlpha((g.glow.getData("alpha") ?? 0.2) * wobble);
      });
    }
    const walk = state.takeWalk();
    if (walk) this.walkTo(walk.id, walk.x, time);
    this.steerMe(state, time, dt);
    for (const move of state.takeRemote()) this.remoteMove(move, time);
    this.animatePeople(time, dt, state);
    this.facades.update(dt, this.reduceMotion);
    this.updateEffects(time, dt, state);

    // 2. Update camera AFTER movement using the fresh frame positions.
    const target = state.takeRequest();
    if (target) {
      this.follow(target.kind === "person" ? target.id : null);
      this.goal = this.cameraFor(target, dt);
      this.fling = { vx: 0, vy: 0 };
    }
    if (this.gestures.active === 0) {
      if (this.following) this.goal = this.followCamera(this.following, dt) ?? this.goal;
      if (this.goal) {
        this.cam = easeCamera(this.cam, this.goal, dt, this.following ? 75 : 110);
        if (this.cam === this.goal) this.goal = null;
      } else if (this.fling.vx || this.fling.vy) {
        const step = glide(this.fling.vx, this.fling.vy, dt);
        const moved = panBy(this.cam, step.dx, step.dy);
        this.cam = clampCamera(moved, this.view, plate, this.range);
        this.fling = { vx: this.cam.x === moved.x ? step.vx : 0, vy: this.cam.y === moved.y ? step.vy : 0 };
      }
    }

    const dpr = this.dpr();
    const main = this.cameras.main;
    main.setZoom(this.cam.zoom * dpr);
    main.centerOn(this.cam.x, this.cam.y);

    // Close up, the full plate; further out, its mipmapped copy, which stays smooth when shrunk.
    if (this.plateImages.length && this.mapImage && !this.mapOnly) {
      const sharp = clamp((this.cam.zoom * dpr - MAP_FROM) / (MAP_TO - MAP_FROM), 0, 1);
      for (const image of this.plateImages) image.setVisible(sharp > 0).setAlpha(sharp);
      this.mapImage.setVisible(sharp < 1);
    }

    state.setCamera(this.cam);
    this.countFrame(time, dt);
  }

  /**
   * Simulates each person's world movement and drives their `CharacterView` adapter with semantic
   * commands (`setLocomotion`, `setMood`, `setFacing`, `setTalking`, `playEmote`, etc.).
   */
  /** Whose detective has been brought to the front of `charactersFront`, so the right one stays there. */
  private frontMost: string | null = null;

  private animatePeople(time: number, dt: number, state: ReturnType<WorldStore["getState"]>) {
    // Your own detective is always drawn above sibling detectives inside `charactersFront` (furniture stays in `occluders`).
    if (state.me && state.me !== this.frontMost) {
      const mine = this.people.find((p) => p.id === state.me);
      mine?.view.bringToFront();
      this.frontMost = state.me;
    }
    const { plate } = this.options;
    const mePerson = state.me ? this.people.find((q) => q.id === state.me) : undefined;
    const nowWall = Date.now();

    // Start choreographed emote body animations & themed particles for any newly received emote!
    for (const e of state.emotes) {
      const key = `${e.sticker}:${e.at}`;
      if (this.seenEmotes.has(key)) continue;
      this.seenEmotes.add(key);
      const who = this.people.find((q) => q.id === e.sticker);
      if (!who) continue;
      const anim = e.anim ?? animForEmote(e.icon, e.label);
      who.view.playEmote(anim, time);
      if (!this.reduceMotion && !this.rewinding) this.spawnEmoteFx(who, anim);
    }
    if (this.seenEmotes.size > 40) {
      const liveKeys = new Set(state.emotes.map((e) => `${e.sticker}:${e.at}`));
      for (const k of this.seenEmotes) if (!liveKeys.has(k)) this.seenEmotes.delete(k);
    }

    let lit: Person | null = null;
    let moved = false;
    const openRooms: string[] = [];
    for (const p of this.people) {
      // Natural idle room pacing for suspects (never leaves their room, stops & turns to face you when you walk up!).
      if (!p.def.detective && !p.def.behind && !this.rewinding && !this.reduceMotion) {
        const nearMe = mePerson && Math.abs(mePerson.at.z - p.at.z) < 40 && Math.abs(mePerson.at.x - p.at.x) < 115;
        const busyNpc = p.id === state.selected || (state.talking[p.id] ?? 0) > nowWall;
        if (nearMe || busyNpc) {
          if (p.target !== null) {
            p.target = null;
            p.walkingSince = null;
          }
          if (nearMe && mePerson && Math.abs(mePerson.at.x - p.at.x) > 8) {
            p.facing = mePerson.at.x < p.at.x ? -1 : 1;
          }
        } else if (p.target === null && time > p.paceAt) {
          const room = plate.rooms.find((r) => p.at.x >= r.x0 && p.at.x <= r.x1 && Math.abs(p.at.z - r.z0) < 40);
          if (room && room.x1 - room.x0 > 150) {
            const minX = Math.max(room.x0 + 50, p.def.x - 105);
            const maxX = Math.min(room.x1 - 50, p.def.x + 105);
            if (maxX - minX > 40) {
              const goalX = minX + Math.random() * (maxX - minX);
              if (Math.abs(goalX - p.at.x) > 22) {
                p.target = goalX;
                p.running = false;
                p.walkingSince = time;
              }
            }
          }
          p.paceAt = time + 6500 + Math.random() * 8500;
        }
      }
      if (p.target !== null) {
        const pace = p.def.detective ? (p.running ? RUN_CM_PER_S : WALK_CM_PER_S) : 58;
        const step = (pace * dt) / 1000;
        const left = p.target - p.at.x;
        p.facing = left < 0 ? -1 : 1;
        if (Math.abs(left) <= step) {
          p.at = { x: p.target, z: p.at.z };
          p.target = null;
          p.walkingSince = null;
          p.running = false;
          if (p.id === state.me) state.reportWalk({ x: p.at.x, z: p.at.z, to: null });
        } else {
          p.at = { x: p.at.x + Math.sign(left) * step, z: p.at.z };
        }
        moved = true;
      }

      const isWalking = p.walkingSince !== null;
      const inRain = p.at.z <= 25 && plate.ambience.rain.some((r) => p.at.x >= r.x0 && p.at.x <= r.x1);
      const feet = toPlate(plate, p.at.x, p.at.z);

      // Occasional idle glancing for non-active standing characters.
      if (!isWalking && !p.view.isPlayingEmote() && p.id !== state.me && p.target === null && !p.route && time > p.glanceAt) {
        p.facing = p.facing === 1 ? -1 : 1;
        p.glanceAt = time + 3500 + Math.random() * 7000;
      }

      // Issue semantic commands to the decoupled CharacterView (works identically for sprites or Spine rigs!).
      const locomotion = locomotionFor(isWalking, p.running, p.route ? p.stairDir : 0);
      p.view.setLocomotion(locomotion, p.walkingSince);
      p.view.setFacing(p.facing);
      p.view.setMood(state.moods[p.id] ?? p.def.mood ?? "idle");
      p.view.setTalking((state.talking[p.id] ?? 0) > nowWall);
      p.view.setSelected(p.id === state.selected);
      p.view.setInRain(inRain);
      p.view.setFloorPosition(feet.x, feet.y);
      p.view.setRoomLight(rgb(lightAt(plate, p.at.x, p.at.z)));
      p.view.setAlpha(this.rewinding ? 0 : 1);
      p.view.update(time, dt);

      // Sprint-brake puff when stopping from a run.
      if (p.view.consumeSprintBrake() && !this.reduceMotion && !this.rewinding && this.dust.length < 44) {
        for (let k = 0; k < 3; k++) {
          this.dust.push({
            x: feet.x + p.facing * (8 + Math.random() * 12),
            y: feet.y - 3 - Math.random() * 5,
            vx: p.facing * (35 + Math.random() * 45),
            vy: -(24 + Math.random() * 36),
            r: (inRain ? 3.2 : 4.8) + Math.random() * 2,
            age: 0,
            life: 0.34,
            color: inRain ? 0xa4dcff : 0xffe4a8,
            gravity: inRain ? 320 : undefined,
          });
        }
      }

      // Outdoor rain-puddle boot splashes OR indoor footstep dust puffs + surface-aware footstep audio!
      if (isWalking) {
        const puffGap = p.running ? 135 : 255;
        if (p.def.detective && !this.reduceMotion && !this.rewinding && time - p.lastPuffAt > puffGap && this.dust.length < 44) {
          p.lastPuffAt = time;
          if (p.id === state.me && (typeof document === "undefined" || !document.hidden)) play(inRain ? "stepWet" : "step");
          const nPuffs = inRain ? (p.running ? 4 : 3) : p.running ? 2 : 1;
          for (let k = 0; k < nPuffs; k++) {
            this.dust.push(
              inRain
                ? {
                    x: feet.x - p.facing * (6 + Math.random() * 14),
                    y: feet.y - 2 - Math.random() * 4,
                    vx: -p.facing * (28 + Math.random() * 56) + (Math.random() - 0.5) * 28,
                    vy: -(68 + Math.random() * 72),
                    r: (p.running ? 3.4 : 2.6) + Math.random() * 1.8,
                    age: 0,
                    life: 0.3 + Math.random() * 0.14,
                    color: k % 2 === 0 ? 0xa4dcff : 0xe4f5ff,
                    gravity: 340,
                  }
                : {
                    x: feet.x - p.facing * (10 + Math.random() * 14),
                    y: feet.y - 3 - Math.random() * 6,
                    vx: -p.facing * (18 + Math.random() * 28),
                    vy: -(12 + Math.random() * 22),
                    r: (p.running ? 5.5 : 3.8) + Math.random() * 3,
                    age: 0,
                    life: 0.34 + Math.random() * 0.16,
                    color: p.running ? 0xffe4a8 : 0xf4ead8,
                  },
            );
          }
        }
      }

      if (p.def.detective) {
        const r = roomAt(plate, p.at.x, p.at.z);
        if (r) openRooms.push(r);
      }
      if (p.id === state.selected) lit = p;
    }
    this.facades.setOpenRooms(openRooms);

    if (moved || this.placed) {
      this.placed = false;
      const positions: Record<string, Spot> = {};
      for (const p of this.people) if (p.at.x !== p.def.x || p.at.z !== p.def.z) positions[p.id] = p.at;
      state.setPositions(positions);
    }
    // Your own detective stands in a gentle, pulsing gold ring planted firmly on the floor (even while jumping!).
    const mine = state.me ? this.people.find((q) => q.id === state.me) : undefined;
    if (this.mineRing) {
      this.mineRing.setVisible(Boolean(mine) && !this.rewinding);
      if (mine) {
        const anchor = mine.view.getAnchor();
        const w = Math.round(anchor.height * (TILE.w / TILE.h) * 1.15);
        if (Math.abs(this.mineRing.width - w) >= 1) this.mineRing.setSize(w, w * 0.26);
        this.mineRing.setPosition(anchor.feetX, anchor.feetY + anchor.height * 0.005);
        this.mineRing.setAlpha(this.reduceMotion ? 0.9 : 0.65 + 0.35 * Math.sin(time / 380));
      }
    }
    if (!this.glow) return;
    this.glow.setVisible(Boolean(lit));
    if (lit) {
      const anchor = lit.view.getAnchor();
      const w = Math.round(anchor.width * 0.8);
      if (Math.abs(this.glow.width - w) >= 1) this.glow.setSize(w, w * 0.22);
      this.glow.setPosition(anchor.feetX, anchor.feetY);
    }
  }

  /**
   * The rewind (W4.2): the world turns blue-grey, the living fade, the rain stops where it is, and the night's ghosts
   * stand where the team's evidence puts them at the slider's minute: solid and pale blue when seen, a faint lilac
   * outline when it's only someone's story. Things (HALO) are drawn by the overlay, with a label.
   */
  private updateRewind(state: ReturnType<WorldStore["getState"]>) {
    const { plate } = this.options;
    const map = state.rewindMap ?? state.view?.rewind ?? null;
    const open = state.rewind.open && Boolean(map);
    if (open !== this.rewinding) {
      this.rewinding = open;
      const tint = open ? REWIND_TINT : 0xffffff;
      for (const image of [...this.plateImages, this.mapImage, ...this.occluderImages]) image?.setTint(tint);
      if (!open) {
        for (const g of this.ghostSprites) {
          g.image.setVisible(false);
          g.glow.setVisible(false);
        }
        this.ghostKey = "";
        state.setGhosts([]);
      }
    }
    if (!open || !map) return;
    const key = `${state.rewind.minute}|${map.sightings.length}|${map.sightings.map((s) => `${s.id}:${s.room}:${s.from}-${s.to}`).join(",")}`;
    if (key === this.ghostKey) return;
    this.ghostKey = key;
    const rooms = map.rooms.map((r) => {
      const box = plate.rooms.find((p) => p.id === r.id);
      return { id: r.id, name: r.name, kind: r.away ? ("away" as const) : r.outdoor ? ("outside" as const) : ("inside" as const), box: box ? { x0: box.x0, x1: box.x1, z0: box.z0, z1: box.z1 } : undefined };
    });
    const { ghosts } = ghostsAt(map.sightings, { rooms, links: plate.links }, state.rewind.minute);
    this.drawGhosts(ghosts);
    state.setGhosts(ghosts);
  }

  private drawGhosts(ghosts: Ghost[]) {
    const { plate } = this.options;
    const people = ghosts.map((g) => ({ g, person: plate.people.find((p) => p.suspect === g.who || p.id === g.who) })).filter((x) => x.person);
    while (this.ghostSprites.length < people.length) {
      const glow = this.add.ellipse(0, 0, 10, 10, 0x9fd8ff, 0.22).setBlendMode(Phaser.BlendModes.ADD);
      const image = this.add.image(0, 0, "cast-0", 0).setOrigin(0.5, FEET);
      this.layers?.ghosts.add([glow, image]);
      this.ghostSprites.push({ image, glow });
    }
    this.ghostSprites.forEach((sprite, i) => {
      const entry = people[i];
      sprite.image.setVisible(Boolean(entry));
      sprite.glow.setVisible(Boolean(entry));
      if (!entry) return;
      const { g, person } = entry;
      const frame = frameOf(person!.id, "idle", plate.caseId);
      if (frame) sprite.image.setTexture(`cast-${frame.sheet}`, frame.frame);
      const s = spriteOf(plate, person!, { x: g.x, z: g.z });
      sprite.image.setPosition(s.feet.x, s.feet.y).setScale(s.scale).setTint(g.says ? 0xc9b5ff : 0x8fe3ff);
      sprite.image.setData("alpha", g.says ? 0.55 : 0.95);
      sprite.glow.setPosition(s.feet.x, s.feet.y - s.box.h * 0.45).setSize(s.box.w * 1.15, s.box.h * 1.1);
      sprite.glow.setData("alpha", g.says ? 0.12 : 0.34);
    });
  }

  /** Which way my detective was last walking under the keys or buttons, so a change is told to teammates once. */
  private steering = 0;
  private steeringRun = false;

  /**
   * My own detective under the keys or the on-screen buttons: held left or right, they walk (or run with Shift / sprint)
   * along their floor and the camera goes with them; up or down at the stairs walks them along the stairs to the other
   * floor. Teammates see it as ordinary walks: a heading when they start or turn, the spot where they stop.
   */
  private steerMe(state: ReturnType<WorldStore["getState"]>, time: number, dt: number) {
    const { plate } = this.options;
    const p = state.me ? this.people.find((q) => q.id === state.me) : undefined;
    if (!p) return;
    const running = state.run;
    const stairSpeed = running ? RUN_CM_PER_S : WALK_CM_PER_S * 1.25;
    const climb = state.takeClimb();
    if (climb && !p.route) {
      const path = stairsFrom(plate, p.at, climb);
      if (path) {
        p.route = path;
        p.stairDir = climb;
        p.target = null;
        p.vx = 0;
        p.running = running;
        p.walkingSince ??= time;
        this.follow(p.id);
      }
    }
    if (p.route) {
      const stairStep = (stairSpeed * dt) / 1000;
      p.running = running;
      const [nx, nz] = p.route[0];
      const dx = nx - p.at.x;
      const dz = nz - p.at.z;
      const dist = Math.hypot(dx, dz);
      if (Math.abs(dx) > 0.5) p.facing = dx < 0 ? -1 : 1;
      if (dist <= stairStep) {
        p.at = { x: nx, z: nz };
        p.route.shift();
        if (!p.route.length) {
          p.route = null;
          p.stairDir = 0;
          // If the player is still holding left/right at the top/bottom of stairs, seamlessly keep walking!
          if (state.steer === 0) {
            p.walkingSince = null;
            p.running = false;
            this.steering = 0;
            this.steeringRun = false;
            state.reportWalk({ x: p.at.x, z: p.at.z, to: null });
          } else {
            this.steering = 0;
          }
        }
      } else {
        p.at = { x: p.at.x + (dx / dist) * stairStep, z: p.at.z + (dz / dist) * stairStep };
      }
      this.placed = true;
      return;
    }
    const dir = state.steer;
    const maxSpeed = running ? RUN_CM_PER_S : WALK_CM_PER_S;
    const wantVx = dir * maxSpeed;
    // Crisp, buttery acceleration (45ms) & braking (35ms) — eliminates robotic binary start/stop!
    const accelTau = dir !== 0 ? 45 : 35;
    p.vx += (wantVx - p.vx) * (1 - Math.exp(-dt / accelTau));
    if (dir === 0 && Math.abs(p.vx) < 8) p.vx = 0;

    if (dir !== 0 || p.vx !== 0) {
      const span = floorSpan(plate, p.at);
      if (!span) {
        p.vx = 0;
        return;
      }
      const x = clamp(p.at.x + (p.vx * dt) / 1000, span.x0, span.x1);
      if (dir !== 0) {
        p.target = null;
        p.facing = dir < 0 ? -1 : 1;
        if (this.gestures.active === 0 && this.following !== p.id) this.follow(p.id);
      }
      p.running = running && dir !== 0;
      if (x !== p.at.x) {
        p.walkingSince ??= time;
        p.at = { x, z: p.at.z };
        this.placed = true;
      } else {
        p.vx = 0;
        p.walkingSince = null;
        p.running = false;
      }
      if (dir !== 0 && (this.steering !== dir || this.steeringRun !== running)) {
        this.steering = dir;
        this.steeringRun = running;
        state.reportWalk({ x: p.at.x, z: p.at.z, to: dir > 0 ? span.x1 : span.x0, run: running });
      }
    } else if (this.steering !== 0) {
      this.steering = 0;
      this.steeringRun = false;
      p.walkingSince = null;
      p.running = false;
      state.reportWalk({ x: p.at.x, z: p.at.z, to: null });
    }
  }

  /** Starts someone walking along their floor to x (cm). */
  private walkTo(id: string, x: number, time: number, run = false) {
    const p = this.people.find((q) => q.id === id);
    if (!p || Math.abs(x - p.at.x) < 2) {
      if (p) p.running = false;
      return;
    }
    p.target = x;
    p.running = run;
    if (p.walkingSince === null) p.walkingSince = time;
    // My own walks go out on the live channel (presence.ts), so teammates see them.
    const state = this.options.store.getState();
    if (id === state.me) state.reportWalk({ x: p.at.x, z: p.at.z, to: x, run });
  }

  /**
   * A teammate's move from the live channel: far from where we draw them (or another floor, or a hello), they're
   * put there at once; then they walk to where they're heading, at the same pace they walk on their own phone.
   */
  private remoteMove(move: { id: string; x: number; z: number; to: number | null; snap: boolean; run?: boolean }, time: number) {
    const p = this.people.find((q) => q.id === move.id);
    if (!p || move.id === this.options.store.getState().me) return;
    if (move.snap || Math.abs(p.at.z - move.z) > 50 || Math.abs(p.at.x - move.x) > 120) {
      p.at = { x: move.x, z: move.z };
      p.target = null;
      p.walkingSince = null;
      p.running = false;
      this.placed = true;
    }
    this.walkTo(p.id, move.to ?? move.x, time, Boolean(move.run));
  }

  /** Frames drawn over the last second, and the slowest, for the frame meter. */
  private countFrame(time: number, dt: number) {
    this.frames.push(dt);
    if (time - this.statsAt < 1000) return;
    const fps = Math.round((this.frames.length * 1000) / Math.max(1, time - this.statsAt));
    const slowest = Math.round(Math.max(...this.frames));
    this.statsAt = time;
    this.frames = [];
    this.options.store.getState().setStatus({ fps, slowest, dpr: this.dpr() });
  }

  private measure() {
    const dpr = this.dpr();
    this.view = { w: this.scale.width / dpr, h: this.scale.height / dpr };
    this.range = zoomRange(this.view, this.options.plate);
    this.options.store.getState().setViewport(this.view, this.range);
  }

  private cameraFor(target: CameraTarget, dt = 16): Camera {
    const { plate } = this.options;
    if (target.kind === "whole") return wholeBuilding(this.view, plate);
    if (target.kind === "closeUp") return closeUpOn(this.view, plate, this.cam.x, this.cam.y);
    if (target.kind === "person") return this.followCamera(target.id, dt) ?? this.cam;
    return onRoom(this.view, plate, target.id, this.cam.zoom, this.range) ?? this.cam;
  }

  /** Spawns themed in-world particles tailored to each emote's body choreography. */
  private spawnEmoteFx(who: Person, anim: EmoteAnim) {
    const anchor = who.view.getAnchor();
    const cx = anchor.bodyX;
    const cy = anchor.bodyY - anchor.height * 0.72;
    if (anim === "cheer") {
      const palette = [0xffe066, 0x6ff2e8, 0xff85a6, 0xffffff];
      for (let i = 0; i < 16; i++) {
        const ang = -Math.PI * 0.92 + (i / 15) * Math.PI * 0.84 + (Math.random() - 0.5) * 0.16;
        const spd = 95 + Math.random() * 115;
        this.sparkles.push({
          x: cx + (Math.random() - 0.5) * 24,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          r: 4.5 + Math.random() * 4.5,
          age: 0,
          life: 0.72 + Math.random() * 0.3,
          color: palette[i % palette.length],
        });
      }
    } else if (anim === "gasp") {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const spd = 115 + Math.random() * 65;
        this.sparkles.push({
          x: cx,
          y: cy - 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          r: 4.8 + Math.random() * 3.5,
          age: 0,
          life: 0.42 + Math.random() * 0.18,
          color: i % 2 === 0 ? 0xffe066 : 0xff7070,
        });
      }
    } else if (anim === "idea") {
      for (let i = 0; i < 12; i++) {
        const ang = -Math.PI + (i / 11) * Math.PI;
        const spd = 55 + Math.random() * 75;
        this.sparkles.push({
          x: cx + Math.cos(ang) * 18,
          y: cy - 22,
          vx: Math.cos(ang) * spd * 0.7,
          vy: -65 - Math.random() * 75,
          r: 5 + Math.random() * 4,
          age: 0,
          life: 0.65 + Math.random() * 0.28,
          color: i % 2 === 0 ? 0xffe66d : 0xfff8dc,
        });
      }
    } else if (anim === "coffee") {
      // Soft rising warm steam puffs!
      for (let i = 0; i < 8; i++) {
        this.dust.push({
          x: cx + who.facing * (14 + Math.random() * 18),
          y: cy + 12 - Math.random() * 16,
          vx: (Math.random() - 0.5) * 22,
          vy: -(32 + Math.random() * 36),
          r: 5.5 + Math.random() * 4,
          age: 0,
          life: 0.75 + Math.random() * 0.35,
          color: 0xf7f1e3,
        });
      }
    } else if (anim === "inspect") {
      for (let i = 0; i < 9; i++) {
        this.sparkles.push({
          x: cx + who.facing * (28 + Math.random() * 36),
          y: cy + 10 + (Math.random() - 0.5) * 34,
          vx: who.facing * (20 + Math.random() * 45),
          vy: -(25 + Math.random() * 45),
          r: 4 + Math.random() * 3.5,
          age: 0,
          life: 0.52 + Math.random() * 0.22,
          color: i % 2 === 0 ? 0x8cefff : 0xfff4d6,
        });
      }
    } else if (anim === "point") {
      for (let i = 0; i < 10; i++) {
        this.sparkles.push({
          x: cx + who.facing * 24,
          y: cy + (Math.random() - 0.5) * 26,
          vx: who.facing * (110 + Math.random() * 95),
          vy: (Math.random() - 0.5) * 45 - 15,
          r: 4 + Math.random() * 3.5,
          age: 0,
          life: 0.45 + Math.random() * 0.2,
          color: i % 2 === 0 ? 0xf2b33d : 0xfff4e0,
        });
      }
    } else if (anim === "sus") {
      for (let i = 0; i < 8; i++) {
        this.sparkles.push({
          x: cx + (Math.random() - 0.5) * 42,
          y: cy - 8 + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 35,
          vy: -(38 + Math.random() * 45),
          r: 3.8 + Math.random() * 3,
          age: 0,
          life: 0.58 + Math.random() * 0.24,
          color: i % 2 === 0 ? 0xc0a3ff : 0xf2b33d,
        });
      }
    } else {
      // Friendly wave sparkles arcing overhead
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI * 0.85 + (i / 9) * Math.PI * 0.7;
        const spd = 55 + Math.random() * 65;
        this.sparkles.push({
          x: cx + who.facing * 12,
          y: cy - 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          r: 4 + Math.random() * 3.5,
          age: 0,
          life: 0.55 + Math.random() * 0.22,
          color: i % 2 === 0 ? 0xffdf73 : 0xfff4e0,
        });
      }
    }
  }

  /** Draws footstep dust puffs & celebratory golden star bursts triggered by emotes or clue finds. */
  private updateEffects(time: number, dt: number, state: ReturnType<WorldStore["getState"]>) {
    if (!this.fxLayer) return;
    this.fxLayer.clear();
    if (this.rewinding || this.reduceMotion) return;

    // Trigger hops & sparkle bursts for standalone bursts (clue finds, pins) without colliding with active emote choreography.
    for (const b of state.bursts) {
      const key = `${b.sticker}:${b.at}`;
      if (this.seenBursts.has(key)) continue;
      this.seenBursts.add(key);
      const who = this.people.find((p) => p.id === b.sticker);
      if (!who || who.view.isPlayingEmote()) continue;
      who.view.triggerHop(time);
      const anchor = who.view.getAnchor();
      const cx = anchor.bodyX;
      const cy = anchor.bodyY - anchor.height * 0.72;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.35;
        const spd = 65 + Math.random() * 95;
        this.sparkles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          r: 4.5 + Math.random() * 4.5,
          age: 0,
          life: 0.55 + Math.random() * 0.25,
          color: i % 3 === 0 ? 0xfff4e0 : b.color,
        });
      }
    }
    if (this.seenBursts.size > 40) {
      const liveKeys = new Set(state.bursts.map((b) => `${b.sticker}:${b.at}`));
      for (const k of this.seenBursts) if (!liveKeys.has(k)) this.seenBursts.delete(k);
    }

    const s = Math.min(dt, 60) / 1000;
    // Dust puffs & outdoor rain-puddle boot splashes
    this.dust = this.dust.filter((d) => d.age < d.life);
    for (const d of this.dust) {
      d.age += s;
      d.x += d.vx * s;
      d.y += d.vy * s;
      if (d.gravity) d.vy += d.gravity * s;
      else d.vx *= 0.92;
      const k = d.age / d.life;
      const alpha = d.gravity ? (1 - k) * 0.85 : (1 - k) * 0.48;
      const radius = d.gravity ? d.r * (1 - k * 0.45) : d.r * (0.7 + k * 0.9);
      this.fxLayer.fillStyle(d.color, alpha).fillCircle(d.x, d.y, radius);
    }
    // Sparkles
    this.sparkles = this.sparkles.filter((sp) => sp.age < sp.life);
    for (const sp of this.sparkles) {
      sp.age += s;
      sp.x += sp.vx * s;
      sp.y += sp.vy * s;
      sp.vy += 170 * s;
      const k = sp.age / sp.life;
      const sz = sp.r * (1 - k * 0.65);
      const a = 1 - k;
      this.fxLayer.fillStyle(sp.color, a);
      this.fxLayer.fillCircle(sp.x, sp.y, sz * 0.65);
      this.fxLayer.lineStyle(2, sp.color, a * 0.85);
      this.fxLayer.lineBetween(sp.x - sz * 1.4, sp.y, sp.x + sz * 1.4, sp.y);
      this.fxLayer.lineBetween(sp.x, sp.y - sz * 1.4, sp.x, sp.y + sz * 1.4);
    }
  }

  /** A close-up on someone, from where their character stands now (frame-rate-independent gentle look-ahead). */
  private followCamera(id: string, dt = 16): Camera | null {
    const p = this.people.find((x) => x.id === id);
    if (!p) return null;
    const anchor = p.view.getAnchor();
    const wantLead = !this.reduceMotion && p.walkingSince !== null ? p.facing * (p.running ? 76 : 38) : 0;
    this.lookAhead += (wantLead - this.lookAhead) * (1 - Math.exp(-Math.max(1, dt) / 260));
    return closeUpOn(this.view, this.options.plate, anchor.feetX + this.lookAhead, anchor.feetY - anchor.height * 0.45);
  }

  private follow(id: string | null) {
    if (this.following === id) return;
    this.following = id;
    this.options.store.getState().setFollowing(id);
  }

  /**
   * A finger or mouse button, in CSS px on the canvas (see startWorld). Ignored until the building
   * is drawn, since there's no camera to move before that.
   */
  pointer(kind: "down" | "move" | "up" | "cancel", id: number, x: number, y: number, t: number) {
    if (!this.plateImages.length) return;
    if (kind === "down") this.apply(this.gestures.down(id, x, y, t));
    else if (kind === "move") this.apply(this.gestures.move(id, x, y, t));
    else if (kind === "up") this.apply(this.gestures.up(id, t));
    else this.gestures.cancel(id);
    // The last finger is up after a pinch out past halfway: settle on the whole building.
    if (this.pinched && this.gestures.active === 0) {
      this.pinched = false;
      const settle = pinchSettle(this.cam, this.view, this.options.plate, this.range);
      if (settle) {
        this.goal = settle;
        this.fling = { vx: 0, vy: 0 };
      }
    }
  }

  /** A mouse wheel turn at (x, y): zoom around the cursor. */
  wheel(x: number, y: number, dy: number) {
    if (!this.plateImages.length) return;
    this.goal = null;
    this.fling = { vx: 0, vy: 0 };
    this.follow(null);
    const zoom = clamp(this.cam.zoom * Math.exp(-dy * WHEEL), this.range.min, this.range.max);
    this.cam = clampCamera(zoomAt(this.cam, this.view, zoom, x, y), this.view, this.options.plate, this.range);
  }

  private apply(events: GestureEvent[]) {
    const { plate, store } = this.options;
    for (const e of events) {
      if (e.kind === "grab") {
        this.goal = null;
        this.fling = { vx: 0, vy: 0 };
        this.follow(null);
      } else if (e.kind === "pan") {
        this.cam = panBy(this.cam, e.dx, e.dy);
      } else if (e.kind === "pinch") {
        this.pinched = true;
        const panned = panBy(this.cam, e.dx, e.dy);
        const zoom = clamp(panned.zoom * e.scale, this.range.min, this.range.max);
        this.cam = zoomAt(panned, this.view, zoom, e.x, e.y);
      } else if (e.kind === "fling") {
        // In close-up a quick swipe pages to the next room; otherwise the picture glides.
        const page = swipeTarget(this.cam, this.view, plate, e.vx, e.vy, this.range);
        if (page) this.goal = page;
        else this.fling = { vx: e.vx, vy: e.vy };
      } else if (e.kind === "tap") {
        const spot = screenToPlate(this.cam, this.view, e.x, e.y);
        const at = Object.fromEntries(this.people.map((p) => [p.id, p.at]));
        const hit = personAt(plate, spot.x, spot.y, TAP_SLACK / this.cam.zoom, at);
        store.getState().select(hit);
        // Clicking empty floor on your current level walks your detective straight there!
        if (!hit && !this.rewinding) {
          const meId = store.getState().me;
          const me = meId ? this.people.find((q) => q.id === meId) : undefined;
          if (me && !me.route) {
            const worldX = plate.extent.x0 + spot.x / plate.pxPerCm;
            const worldZ = plate.extent.z1 - spot.y / plate.pxPerCm;
            const span = floorSpan(plate, me.at);
            if (span && worldZ >= me.at.z - 40 && worldZ <= me.at.z + 240 && worldX >= span.x0 - 40 && worldX <= span.x1 + 40) {
              const goalX = clamp(worldX, span.x0, span.x1);
              this.walkTo(me.id, goalX, this.time.now, Math.abs(goalX - me.at.x) > 260);
              this.follow(me.id);
            }
          }
        }
      } else if (e.kind === "doubleTap") {
        // Zoomed out: dive in where you tapped. Zoomed in: back out to the whole building.
        const spot = screenToPlate(this.cam, this.view, e.x, e.y);
        this.goal = isZoomedOut(this.cam, this.range) || this.cam.zoom < this.range.closeUp * 0.95
          ? closeUpOn(this.view, plate, spot.x, spot.y)
          : wholeBuilding(this.view, plate);
      }
    }
    this.cam = clampCamera(this.cam, this.view, plate, this.range);
  }
}

/** Starts the world inside `parent` (which sets its size) and returns how to stop it. */
export function startWorld(parent: HTMLElement, options: WorldOptions) {
  const density = () => clamp(window.devicePixelRatio || 1, 1, options.maxDpr);
  let dpr = density();
  const cssSize = () => ({ w: Math.max(1, parent.clientWidth), h: Math.max(1, parent.clientHeight) });
  const first = cssSize();
  const scene = new BuildingScene(options, () => dpr);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    canvasStyle: "display: block",
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    // Phaser's own input is off: it drops a finger's moves while it's over any page element on top of
    // the canvas (the HUD), and looks up the element under every finger on every move. Each kind has
    // to be turned off by name: `input: false` alone leaves touch on.
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    render: { antialias: true, roundPixels: false, mipmapFilter: "LINEAR_MIPMAP_LINEAR" },
    // The canvas holds dpr× as many pixels as it covers, and Phaser shows it at 1/dpr of that.
    scale: {
      mode: Phaser.Scale.NONE,
      width: Math.round(first.w * dpr),
      height: Math.round(first.h * dpr),
      zoom: 1 / dpr,
      autoRound: false,
      expandParent: false,
    },
    scene,
  });

  // Fingers and the mouse come straight from the DOM. Capturing each pointer keeps its moves coming
  // while it slides over the HUD, and touch-action: none on `parent` keeps the browser from scrolling.
  let box = parent.getBoundingClientRect();
  const at = (e: PointerEvent | WheelEvent) => ({ x: e.clientX - box.left, y: e.clientY - box.top });
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    box = parent.getBoundingClientRect();
    try {
      parent.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone; its up or cancel follows.
    }
    const { x, y } = at(e);
    scene.pointer("down", e.pointerId, x, y, e.timeStamp);
  };
  const onMove = (e: PointerEvent) => {
    const { x, y } = at(e);
    scene.pointer("move", e.pointerId, x, y, e.timeStamp);
  };
  const onUp = (e: PointerEvent) => scene.pointer("up", e.pointerId, 0, 0, e.timeStamp);
  const onCancel = (e: PointerEvent) => scene.pointer("cancel", e.pointerId, 0, 0, e.timeStamp);
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    box = parent.getBoundingClientRect();
    const { x, y } = at(e);
    scene.wheel(x, y, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
  };
  const onMenu = (e: Event) => e.preventDefault();
  parent.addEventListener("pointerdown", onDown);
  parent.addEventListener("pointermove", onMove);
  parent.addEventListener("pointerup", onUp);
  parent.addEventListener("pointercancel", onCancel);
  parent.addEventListener("wheel", onWheel, { passive: false });
  parent.addEventListener("contextmenu", onMenu);

  const observer = new ResizeObserver(() => {
    const { w, h } = cssSize();
    dpr = density();
    const width = Math.round(w * dpr);
    const height = Math.round(h * dpr);
    if (game.scale.width === width && game.scale.height === height && game.scale.zoom === 1 / dpr) return;
    game.scale.setZoom(1 / dpr);
    game.scale.resize(width, height);
    scene.resized();
  });
  observer.observe(parent);

  return {
    stop() {
      observer.disconnect();
      parent.removeEventListener("pointerdown", onDown);
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerup", onUp);
      parent.removeEventListener("pointercancel", onCancel);
      parent.removeEventListener("wheel", onWheel);
      parent.removeEventListener("contextmenu", onMenu);
      game.destroy(true);
    },
  };
}
