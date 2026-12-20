/**
 * The Phaser side of the world screen (W0.3): the painted building, its people and the camera.
 * Only ever loaded in the browser, through a dynamic import in WorldCanvas, so Phaser stays out of
 * every other page and out of server rendering.
 *
 * The camera's numbers live in the shared store (src/lib/world/store.ts) in CSS px; this scene
 * draws them at the canvas's pixel density, which is the screen's capped at `maxDpr`.
 */
import * as Phaser from "phaser";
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
import { drawOrder, FEET, lightAt, outlineBox, personAt, spriteOf, toPlate, type Spot } from "@/lib/world/geometry";
import { floorSpan, stairsFrom } from "@/lib/world/steer";
import { Gestures, type GestureEvent } from "@/lib/world/gestures";
import type { WorldPerson, WorldPlate } from "@/lib/world/plates";
import { frameOf, poseAt, RUN_CM_PER_S, SHEET_GAP, SHEETS, TILE, WALK_CM_PER_S, type Pose } from "@/lib/world/sprites";
import type { CameraTarget, WorldStore } from "@/lib/world/store";
import { Ambience } from "./ambience";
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
};

/** Below this many canvas pixels per plate pixel the small, mipmapped copy of the plate is drawn instead; the two cross-fade. */
const MAP_FROM = 0.45;
const MAP_TO = 0.6;
/** How much bigger a tap target is than the art, in CSS px. */
const TAP_SLACK = 14;
/** Mouse wheel zoom speed. */
const WHEEL = 0.0015;
/** A selected person grows by this much. */
const SELECTED_GROWTH = 0.06;
/**
 * A contact shadow: two ellipses, a wide faint one and a small dark one inside it, which reads as a soft shadow.
 * Widths are a share of the sprite's tile; SHADOW_FLAT is height over width.
 */
const SHADOW_WIDTH = 0.8;
const SHADOW_CORE = 0.6;
const SHADOW_FLAT = 0.17;
const SHADOW_ALPHA = { rim: 0.3, core: 0.45 };
const SHADOW_COLOUR = 0x06040e;
/** The rewind's blue-grey over the painted building. */
const REWIND_TINT = 0x6a7aae;
/** How quickly someone's colour follows the room light they walk into, in ms. */
const TINT_MS = 260;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Someone in the building. `height` is the sprite's height in plate px before breathing and growing, so following
 * them doesn't wobble. `at` is where their feet are in world cm; `target` the x they're walking to, if any.
 */
type Person = {
  id: string;
  def: WorldPerson;
  image: Phaser.GameObjects.Image;
  shadow: { rim: Phaser.GameObjects.Ellipse; core: Phaser.GameObjects.Ellipse };
  scale: number;
  height: number;
  phase: number;
  grow: number;
  at: Spot;
  target: number | null;
  /** The rest of a walk that leaves the floor (the stairs), point by point, when taking one. */
  route: [number, number][] | null;
  walkingSince: number | null;
  running: boolean;
  facing: 1 | -1;
  pose: Pose | null;
  /** When they next glance the other way while standing (scene time, ms). */
  glanceAt: number;
  /** When a startled hop began (a mood turning shocked, cracked or nervous), or null. */
  hopFrom: number | null;
  lastMood: string | null;
  tint: [number, number, number];
};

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
    for (let i = 0; i < SHEETS; i++) {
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

    // Back to front: the zoomed-out copy, the plate, a glow under whoever is selected, the people
    // behind furniture, the furniture cut out of the plate, then everyone else.
    this.mapImage = this.add.image(0, 0, "plate-map").setOrigin(0).setDisplaySize(plate.size.w, plate.size.h);
    this.plateImages = plate.tiles.map((t, i) => this.add.image(t.x, 0, `plate-${i}`).setOrigin(0).setVisible(!this.mapOnly));
    // Rain, flickers, steam, LEDs, clocks and clouds, over the plate and under the people.
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.ambience = new Ambience(this, plate, Boolean(reduced));
    this.glow = this.add.ellipse(0, 0, 10, 10, 0xffe6a7, 0.32).setVisible(false);
    this.mineRing = this.add.ellipse(0, 0, 10, 10, 0xf2b33d, 0.22).setStrokeStyle(5, 0xf2b33d, 0.95).setVisible(false);
    let furnished = false;
    const furnish = () => {
      furnished = true;
      for (const o of plate.occluders) {
        const box = outlineBox(plate, o.outline);
        this.occluderImages.push(this.add.image(box.x, box.y, `occluder-${o.id}`).setOrigin(0).setDisplaySize(box.w, box.h));
      }
    };
    for (const person of drawOrder(plate)) {
      if (!person.behind && !furnished) furnish();
      const sprite = spriteOf(plate, person);
      // Each person's shadow goes just before them, so furniture covers both alike.
      // Made 100 px wide, then scaled each frame: re-shaping an ellipse rebuilds its outline, scaling doesn't.
      const shadow = {
        rim: this.add.ellipse(sprite.feet.x, sprite.feet.y, 100, 100 * SHADOW_FLAT, SHADOW_COLOUR, SHADOW_ALPHA.rim),
        core: this.add.ellipse(sprite.feet.x, sprite.feet.y, 100 * SHADOW_CORE, 100 * SHADOW_CORE * SHADOW_FLAT, SHADOW_COLOUR, SHADOW_ALPHA.core),
      };
      const image = this.add.image(sprite.feet.x, sprite.feet.y, "cast-0", 0).setOrigin(0.5, FEET).setScale(sprite.scale);
      const light = rgb(lightAt(plate, person.x, person.z));
      this.people.push({
        id: person.id,
        def: person,
        image,
        shadow,
        scale: sprite.scale,
        height: sprite.box.h,
        phase: person.delay * 1000,
        grow: 1,
        at: { x: person.x, z: person.z },
        target: null,
        route: null,
        glanceAt: 4000 + Math.random() * 6000,
        hopFrom: null,
        lastMood: null,
        walkingSince: null,
        running: false,
        facing: 1,
        pose: null,
        tint: light,
      });
    }
    if (!furnished) furnish();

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
    // Phaser's own delta is smoothed; the frame meter wants the real one.
    const dt = Math.min(this.game.loop.rawDelta, 100);

    const target = state.takeRequest();
    if (target) {
      this.follow(target.kind === "person" ? target.id : null);
      this.goal = this.cameraFor(target);
      this.fling = { vx: 0, vy: 0 };
    }
    if (this.gestures.active === 0) {
      // Keep whoever we follow in the middle, wherever they go.
      if (this.following) this.goal = this.followCamera(this.following) ?? this.goal;
      if (this.goal) {
        this.cam = easeCamera(this.cam, this.goal, dt);
        if (this.cam === this.goal) this.goal = null;
      } else if (this.fling.vx || this.fling.vy) {
        const step = glide(this.fling.vx, this.fling.vy, dt);
        const moved = panBy(this.cam, step.dx, step.dy);
        this.cam = clampCamera(moved, this.view, plate, this.range);
        // Stop at an edge instead of pushing against it.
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

    this.updateRewind(state);
    if (!this.rewinding) this.ambience?.update(time, dt);
    // Ghosts flicker a little, like a worn tape (steady with reduced motion).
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
    state.setCamera(this.cam);
    this.countFrame(time, dt);
  }

  /**
   * Everyone, every frame: walkers move along their floor with their walk playing and face the way they go; those
   * standing breathe a little, out of step, in their mood. Each takes on the colour of the room's light, has a soft
   * shadow at their feet, and whoever is selected grows and stands in a pool of light.
   */
  /** Whose detective has been brought to the front of the people, so the right one stays there. */
  private frontMost: string | null = null;

  private animatePeople(time: number, dt: number, state: ReturnType<WorldStore["getState"]>) {
    // Your own detective is always drawn in front of the other people (furniture still goes in front of everyone).
    if (state.me && state.me !== this.frontMost) {
      const mine = this.people.find((p) => p.id === state.me);
      const last = this.people.reduce<Person | null>((top, p) => (!top || this.children.getIndex(p.image) > this.children.getIndex(top.image) ? p : top), null);
      if (mine && last && mine !== last) this.children.moveAbove(mine.image, last.image);
      this.frontMost = state.me;
    }
    const { plate } = this.options;
    const ease = 1 - Math.exp(-dt / 90);
    const tintEase = 1 - Math.exp(-dt / TINT_MS);
    let lit: Person | null = null;
    let moved = false;
    for (const p of this.people) {
      if (p.target !== null) {
        const pace = p.running ? RUN_CM_PER_S : WALK_CM_PER_S;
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
      const mood = state.moods[p.id] ?? p.def.mood ?? "idle";
      const pose = poseAt(mood, p.walkingSince === null ? null : time - p.walkingSince, p.running);
      if (pose !== p.pose) {
        const frame = frameOf(p.id, pose, plate.caseId);
        if (frame) p.image.setTexture(`cast-${frame.sheet}`, frame.frame);
        p.pose = pose;
      }

      const feet = toPlate(plate, p.at.x, p.at.z);
      const want = p.id === state.selected ? 1 + SELECTED_GROWTH : 1;
      p.grow += (want - p.grow) * ease;
      // Breathing only while standing: the walk has its own rise and fall.
      const breath = p.walkingSince === null ? Math.sin(((time + p.phase) / 1700) * Math.PI * 2) : 0;
      // A little life: a bounce and lean in the walk; standing, a slow sway and now and then a glance the other way;
      // a bob while they talk; a hop when they're startled.
      let lift = 0;
      let lean = 0;
      if (p.walkingSince !== null) {
        const t = (time - p.walkingSince) / 1000;
        const freq = p.running ? 3.8 : 2.4;
        lift = Math.abs(Math.sin(t * Math.PI * freq)) * p.height * (p.running ? 0.044 : 0.03);
        lean = Math.sin(t * Math.PI * freq) * (p.running ? 0.05 : 0.035) + (p.running ? p.facing * 0.035 : 0);
      } else {
        lean = Math.sin(((time + p.phase * 3) / 2600) * Math.PI * 2) * 0.018;
        const mine = p.id === state.me;
        if (!mine && p.target === null && !p.route && time > p.glanceAt) {
          p.facing = p.facing === 1 ? -1 : 1;
          p.glanceAt = time + 3500 + Math.random() * 7000;
        }
      }
      if ((state.talking[p.id] ?? 0) > Date.now()) lift += Math.abs(Math.sin(time / 85)) * p.height * 0.014;
      if (mood !== p.lastMood) {
        if (p.lastMood !== null && (mood === "shocked" || mood === "cracked" || mood === "nervous")) p.hopFrom = time;
        p.lastMood = mood;
      }
      if (p.hopFrom !== null) {
        const k = (time - p.hopFrom) / 460;
        if (k >= 1) p.hopFrom = null;
        else lift += Math.sin(k * Math.PI) * p.height * 0.09;
      }
      if (this.reduceMotion) {
        lift = 0;
        lean = 0;
      }
      p.image.setFlipX(p.facing < 0);
      p.image.setPosition(feet.x, feet.y - lift);
      p.image.setRotation(lean);
      p.image.setScale(p.scale * p.grow * (1 - 0.004 * breath), p.scale * p.grow * (1 + 0.012 * breath));

      // A foot off the floor makes the shadow a touch smaller and lighter.
      const footUp = pose === "walk-b" || pose === "walk-c";
      const w = p.height * (TILE.w / TILE.h) * SHADOW_WIDTH * p.grow * (footUp ? 0.9 : 1);
      const fade = footUp ? 0.8 : 1;
      for (const part of [p.shadow.rim, p.shadow.core]) part.setPosition(feet.x, feet.y - p.height * 0.01).setScale(w / 100);
      // In the rewind the living step out of the picture: only the night's ghosts are there.
      const living = this.rewinding ? 0 : 1;
      p.image.setAlpha(living);
      p.shadow.rim.setAlpha(SHADOW_ALPHA.rim * fade * living);
      p.shadow.core.setAlpha(SHADOW_ALPHA.core * fade * living);

      const light = rgb(lightAt(plate, p.at.x, p.at.z));
      p.tint = p.tint.map((c, k) => c + (light[k] - c) * tintEase) as [number, number, number];
      p.image.setTint((Math.round(p.tint[0]) << 16) | (Math.round(p.tint[1]) << 8) | Math.round(p.tint[2]));

      if (p.id === state.selected) lit = p;
    }
    if (moved || this.placed) {
      this.placed = false;
      const positions: Record<string, Spot> = {};
      for (const p of this.people) if (p.at.x !== p.def.x || p.at.z !== p.def.z) positions[p.id] = p.at;
      state.setPositions(positions);
    }
    // Your own detective stands in a gentle, pulsing gold ring.
    const mine = state.me ? this.people.find((q) => q.id === state.me) : undefined;
    if (this.mineRing) {
      this.mineRing.setVisible(Boolean(mine) && !this.rewinding);
      if (mine) {
        const w = Math.round(mine.height * (TILE.w / TILE.h) * 1.15);
        if (Math.abs(this.mineRing.width - w) >= 1) this.mineRing.setSize(w, w * 0.26);
        this.mineRing.setPosition(mine.image.x, mine.image.y + mine.height * 0.005);
        this.mineRing.setAlpha(this.reduceMotion ? 0.9 : 0.65 + 0.35 * Math.sin(time / 380));
      }
    }
    if (!this.glow) return;
    this.glow.setVisible(Boolean(lit));
    if (lit) {
      // Re-shaping an ellipse rebuilds its outline, so only do it when the size really changes.
      const w = Math.round(lit.image.displayWidth * 0.8);
      if (Math.abs(this.glow.width - w) >= 1) this.glow.setSize(w, w * 0.22);
      this.glow.setPosition(lit.image.x, lit.image.y);
    }
  }

  /**
   * The rewind (W4.2): the world turns blue-grey, the living fade, the rain stops where it is, and the night's ghosts
   * stand where the team's evidence puts them at the slider's minute: solid and pale blue when seen, a faint lilac
   * outline when it's only someone's story. Things (HALO) are drawn by the overlay, with a label.
   */
  private updateRewind(state: ReturnType<WorldStore["getState"]>) {
    const { plate } = this.options;
    const map = state.view?.rewind ?? null;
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
    const key = `${state.rewind.minute}|${map.sightings.length}|${map.sightings.map((s) => s.id).join(",").length}`;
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
    const people = ghosts.map((g) => ({ g, person: plate.people.find((p) => p.suspect === g.who) })).filter((x) => x.person);
    while (this.ghostSprites.length < people.length) {
      const glow = this.add.ellipse(0, 0, 10, 10, 0x9fd8ff, 0.22).setBlendMode(Phaser.BlendModes.ADD);
      const image = this.add.image(0, 0, "cast-0", 0).setOrigin(0.5, FEET);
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
    const step = ((running ? RUN_CM_PER_S : WALK_CM_PER_S) * dt) / 1000;
    const climb = state.takeClimb();
    if (climb && !p.route) {
      const path = stairsFrom(plate, p.at, climb);
      if (path) {
        p.route = path;
        p.target = null;
        p.running = running;
        p.walkingSince ??= time;
        this.follow(p.id);
      }
    }
    if (p.route) {
      p.running = running;
      const [nx, nz] = p.route[0];
      const dx = nx - p.at.x;
      const dz = nz - p.at.z;
      const dist = Math.hypot(dx, dz);
      if (Math.abs(dx) > 0.5) p.facing = dx < 0 ? -1 : 1;
      if (dist <= step) {
        p.at = { x: nx, z: nz };
        p.route.shift();
        if (!p.route.length) {
          p.route = null;
          p.walkingSince = null;
          p.running = false;
          this.steering = 0;
          this.steeringRun = false;
          state.reportWalk({ x: p.at.x, z: p.at.z, to: null });
        }
      } else {
        p.at = { x: p.at.x + (dx / dist) * step, z: p.at.z + (dz / dist) * step };
      }
      this.placed = true;
      return;
    }
    const dir = state.steer;
    if (dir !== 0) {
      const span = floorSpan(plate, p.at);
      if (!span) return;
      const x = clamp(p.at.x + dir * step, span.x0, span.x1);
      p.target = null;
      p.facing = dir < 0 ? -1 : 1;
      p.running = running;
      if (x !== p.at.x) {
        p.walkingSince ??= time;
        p.at = { x, z: p.at.z };
        this.placed = true;
      } else {
        p.walkingSince = null;
        p.running = false;
      }
      if (this.steering !== dir || this.steeringRun !== running) {
        this.steering = dir;
        this.steeringRun = running;
        state.reportWalk({ x: p.at.x, z: p.at.z, to: dir > 0 ? span.x1 : span.x0, run: running });
        if (this.following !== p.id) this.follow(p.id);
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

  private cameraFor(target: CameraTarget): Camera {
    const { plate } = this.options;
    if (target.kind === "whole") return wholeBuilding(this.view, plate);
    if (target.kind === "closeUp") return closeUpOn(this.view, plate, this.cam.x, this.cam.y);
    if (target.kind === "person") return this.followCamera(target.id) ?? this.cam;
    return onRoom(this.view, plate, target.id, this.cam.zoom, this.range) ?? this.cam;
  }

  /** A close-up on someone, from where their sprite is now (so it keeps up once people walk). */
  private followCamera(id: string): Camera | null {
    const p = this.people.find((x) => x.id === id);
    return p ? closeUpOn(this.view, this.options.plate, p.image.x, p.image.y - p.height * 0.45) : null;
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
