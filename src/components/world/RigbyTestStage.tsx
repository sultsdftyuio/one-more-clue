"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { EmoteAnim } from "@/lib/world/anim";
import type { WorldPlate } from "@/lib/world/plates";

type LightMode = "warm" | "cool" | "neutral";

const ROOM_LIGHTS: Record<LightMode, { label: string; rgb: [number, number, number]; bg: string }> = {
  warm: { label: "Warm Bakery Light", rgb: [255, 224, 184], bg: "bg-[#E6A345] text-ink" },
  cool: { label: "Cool Rainy Pier", rgb: [164, 202, 245], bg: "bg-[#6BA3D6] text-ink" },
  neutral: { label: "Neutral White", rgb: [255, 255, 255], bg: "bg-cream text-ink" },
};

const EMOTES: { id: EmoteAnim; label: string }[] = [
  { id: "wave", label: "👋 Wave" },
  { id: "inspect", label: "🔍 Inspect" },
  { id: "sus", label: "🤨 Sus" },
  { id: "gasp", label: "😱 Gasp" },
  { id: "cheer", label: "🎉 Cheer" },
];

type TestController = {
  setRoomLight: (rgb: [number, number, number]) => void;
  playEmote: (anim: EmoteAnim) => void;
  playDirectAnim: (name: string) => void;
  walkToX: (xPx: number) => void;
};

/** Minimal synthetic WorldPlate calibrated to the 960x540 test stage (1 px/cm). */
const TEST_PLATE: WorldPlate = {
  caseId: "rigby-test",
  label: "Rigby2D Phaser 4 WebGL integration test stage",
  extent: { x0: 0, x1: 960, z0: 0, z1: 540 },
  pxPerCm: 1,
  size: { w: 960, h: 540 },
  tiles: [{ x: 0, w: 960 }],
  rooms: [{ id: "stage", name: "Test Stage", x0: 0, x1: 960, z0: 0, z1: 540, light: 0xffffff }],
  people: [{ id: "nila", x: 300, z: 72, behind: true, delay: 0 }],
  occluders: [],
  ambience: { rain: [], windows: [], leds: [], flicker: null, steam: [], clocks: [], clouds: null },
  looks: [],
  links: [],
};

export function RigbyTestStage() {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<TestController | null>(null);
  const [status, setStatus] = useState("Booting Phaser 4 WebGL + Rigby2D 0.6.2…");
  const [anims, setAnims] = useState<string[]>([]);
  const [activeAnim, setActiveAnim] = useState<string>("");
  const [light, setLight] = useState<LightMode>("warm");
  const [charX, setCharX] = useState(300);

  useEffect(() => {
    let alive = true;
    let game: import("phaser").Game | null = null;

    (async () => {
      const [Phaser, { createWorldLayers }, { getRigbyPhaser, RigbyCharacterView }] = await Promise.all([
        import("phaser"),
        import("./layers"),
        import("./RigbyCharacterView"),
      ]);
      if (!alive || !hostRef.current) return;

      const { RigbyPlugin } = getRigbyPhaser();
      const held = new Set<string>();
      const onKeyDown = (e: KeyboardEvent) => held.add(e.code);
      const onKeyUp = (e: KeyboardEvent) => held.delete(e.code);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      class RigbySandboxScene extends Phaser.Scene {
        private view: InstanceType<typeof RigbyCharacterView> | null = null;
        private posX = 300;
        private targetX: number | null = null;
        private walkingSince: number | null = null;
        private facing: 1 | -1 = 1;
        private headDot: Phaser.GameObjects.Arc | null = null;

        preload() {
          const loader = this.load as Phaser.Loader.LoaderPlugin & {
            rigby: (key: string, skelUrl: string, atlasUrl: string) => void;
          };
          loader.rigby("nila-demo", "/dev/rigby-demo/nila.skel", "/dev/rigby-demo/nila.atlas");
        }

        create() {
          const layers = createWorldLayers(this);

          // Layer 10 (backdrop): calm twilight sky + harbor horizon
          const sky = this.add.rectangle(480, 270, 960, 540, 0x1d2e42);
          const water = this.add.rectangle(480, 410, 960, 140, 0x2a455e);
          layers.backdrop.add([sky, water]);

          // Layer 20 (interiors): right-side Harbor Bakery test room + walk floor
          const roomWall = this.add.rectangle(690, 290, 440, 356, 0x9c7356).setStrokeStyle(4, 0x473026);
          const floor = this.add.rectangle(480, 504, 960, 72, 0x2a384c);
          const walkLine = this.add.rectangle(480, 468, 960, 2, 0xf5d061, 0.45);
          const roomLabel = this.add.text(490, 130, "HARBOR BAKERY · TEST ROOM", {
            fontFamily: "monospace",
            fontSize: "14px",
            color: "#FAF5EA",
          });
          const pierLabel = this.add.text(42, 130, "HARBOR PIER · OUTDOORS", {
            fontFamily: "monospace",
            fontSize: "14px",
            color: "#9EC2D9",
          });
          layers.interiors.add([roomWall, floor, walkLine, roomLabel, pierLabel]);

          // Layer 40 (charactersBack): Rigby2D skeleton via our exact CharacterView adapter!
          const view = new RigbyCharacterView(
            {
              scene: this,
              layer: layers.charactersBack,
              plate: TEST_PLATE,
              person: TEST_PLATE.people[0],
              startAt: { x: 300, z: 72 },
              initialLight: ROOM_LIGHTS.warm.rgb,
              reduceMotion: false,
            },
            { key: "nila-demo", scaleAdjust: 1.0 },
          );
          this.view = view;

          // Layer 50 (occluders): waist-height Bakery Counter drawn OVER the Rigby2D character!
          const counterBody = this.add.rectangle(690, 424, 240, 92, 0x4d736a).setStrokeStyle(3, 0x35524b);
          const counterTop = this.add.rectangle(690, 376, 252, 14, 0xa8744b);
          const counterText = this.add.text(690, 424, "OCCLUDER COUNTER\n(Layer 50 — walks behind!)", {
            fontFamily: "monospace",
            fontSize: "11px",
            color: "#E8F5F0",
            align: "center",
          }).setOrigin(0.5);
          layers.occluders.add([counterBody, counterTop, counterText]);

          // Layer 80 (fx): tiny yellow dot tracking Rigby's real head bone anchor!
          this.headDot = this.add.circle(300, 200, 6, 0xf5d061).setStrokeStyle(2, 0x111726);
          layers.fx.add(this.headDot);

          const available = view.getSkeleton().animationNames;
          setAnims(available);
          setActiveAnim(available[0] ?? "idle");
          setStatus(`Phaser ${Phaser.VERSION} WebGL + Rigby2D 0.6.2 ready (${available.length} animations)`);

          ctrlRef.current = {
            setRoomLight: (rgb) => view.setRoomLight(rgb),
            playEmote: (anim) => view.playEmote(anim, this.time.now),
            playDirectAnim: (name) => {
              view.getSkeleton().play(name, true, 0.16);
              setActiveAnim(name);
            },
            walkToX: (xPx) => {
              this.targetX = Math.max(90, Math.min(870, xPx));
            },
          };

          // Dev QA inspection hook
          (window as unknown as { __rigbyTest?: unknown }).__rigbyTest = {
            phaserVersion: Phaser.VERSION,
            animations: available,
            walkTo: (x: number) => ctrlRef.current?.walkToX(x),
            setLight: (mode: LightMode) => ctrlRef.current?.setRoomLight(ROOM_LIGHTS[mode].rgb),
            getAnchor: () => view.getAnchor(),
          };

          this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            view.destroy();
          });
        }

        update(time: number, delta: number) {
          if (!this.view) return;
          const dt = Math.min(delta, 40) / 1000;
          const left = held.has("ArrowLeft") || held.has("KeyA");
          const right = held.has("ArrowRight") || held.has("KeyD");
          const running = held.has("ShiftLeft") || held.has("ShiftRight");

          let dir: -1 | 0 | 1 = 0;
          if (left || right) {
            this.targetX = null;
            dir = ((right ? 1 : 0) - (left ? 1 : 0)) as -1 | 0 | 1;
          } else if (this.targetX !== null) {
            const diff = this.targetX - this.posX;
            if (Math.abs(diff) <= 6) {
              this.posX = this.targetX;
              this.targetX = null;
            } else {
              dir = diff > 0 ? 1 : -1;
            }
          }

          if (dir !== 0) {
            this.facing = dir;
            const speed = running ? 320 : 185;
            this.posX = Math.max(90, Math.min(870, this.posX + dir * speed * dt));
            if (this.walkingSince === null) this.walkingSince = time;
            this.view.setLocomotion(running ? "run" : "walk", this.walkingSince);
            this.view.setFacing(this.facing);
          } else {
            this.walkingSince = null;
            this.view.setLocomotion("idle", null);
          }

          this.view.setFloorPosition(this.posX, 468);
          this.view.update(time, delta);

          const anchor = this.view.getAnchor();
          if (this.headDot) this.headDot.setPosition(anchor.headX, anchor.headY);
          if (Math.round(this.posX) !== charX && time % 120 < delta) {
            setCharX(Math.round(this.posX));
          }
        }
      }

      game = new Phaser.Game({
        type: Phaser.WEBGL,
        parent: hostRef.current,
        width: 960,
        height: 540,
        backgroundColor: "#111726",
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        plugins: {
          scene: [{ key: "RigbyPlugin", plugin: RigbyPlugin, mapping: "rigby" }],
        },
        scene: RigbySandboxScene,
      });
    })();

    return () => {
      alive = false;
      ctrlRef.current = null;
      game?.destroy(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-h-screen bg-[#0D1320] px-4 py-6 text-cream">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-[#151E32] px-4 py-3">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-mustard">
              Dev-Only Runtime Check · Rigby2D 0.6.2 + Phaser 4 WebGL
            </p>
            <h1 className="font-display text-2xl text-cream">RigbyCharacterView Live Sandbox</h1>
            <p className="text-xs text-cream/75">{status}</p>
          </div>
          <Link
            href="/world/harbor"
            className="rounded-full border-2 border-ink bg-mustard px-4 py-1.5 text-xs font-black text-ink shadow-pop-sm"
          >
            Back to /world/harbor
          </Link>
        </header>

        <div className="overflow-hidden rounded-2xl border-2 border-[#2A3B5E] bg-[#111726] shadow-lg">
          <div ref={hostRef} className="aspect-video w-full" />
        </div>

        <section className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-[#2A3B5E] bg-[#151E32] p-3">
            <h2 className="mb-2 text-xs font-black uppercase tracking-wider text-mustard">1. Walk & Layer Depth</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => ctrlRef.current?.walkToX(260)}
                className="cursor-pointer rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-extrabold text-ink"
              >
                Walk to Pier (Left)
              </button>
              <button
                type="button"
                onClick={() => ctrlRef.current?.walkToX(690)}
                className="cursor-pointer rounded-full border-2 border-ink bg-teal px-3 py-1 text-xs font-extrabold text-ink"
              >
                Walk Behind Counter (Right)
              </button>
            </div>
            <p className="mt-2 text-xs text-cream/70">Or use A/D / Arrow keys (hold Shift to run). X = {charX}px</p>
          </div>

          <div className="rounded-xl border border-[#2A3B5E] bg-[#151E32] p-3">
            <h2 className="mb-2 text-xs font-black uppercase tracking-wider text-mustard">2. Room Light RGB Tint</h2>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(ROOM_LIGHTS) as LightMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setLight(mode);
                    ctrlRef.current?.setRoomLight(ROOM_LIGHTS[mode].rgb);
                  }}
                  className={`cursor-pointer rounded-full border-2 border-ink px-3 py-1 text-xs font-extrabold ${
                    light === mode ? ROOM_LIGHTS[mode].bg : "bg-[#0F1626] text-cream/80"
                  }`}
                >
                  {ROOM_LIGHTS[mode].label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#2A3B5E] bg-[#151E32] p-3">
            <h2 className="mb-2 text-xs font-black uppercase tracking-wider text-mustard">3. CharacterView Emotes</h2>
            <div className="flex flex-wrap gap-1.5">
              {EMOTES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => ctrlRef.current?.playEmote(e.id)}
                  className="cursor-pointer rounded-full border-2 border-ink bg-[#222F4C] px-2.5 py-1 text-xs font-bold text-cream hover:bg-mustard hover:text-ink"
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {anims.length > 0 && (
          <section className="rounded-xl border border-[#2A3B5E] bg-[#151E32] p-3">
            <h2 className="mb-2 text-xs font-black uppercase tracking-wider text-mustard">
              4. Skeleton Animations ({anims.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {anims.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => ctrlRef.current?.playDirectAnim(name)}
                  className={`cursor-pointer rounded-full border-2 border-ink px-3 py-1 text-xs font-bold ${
                    activeAnim === name ? "bg-mustard text-ink" : "bg-[#0F1626] text-cream/80 hover:bg-[#1E2B47]"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </section>
        )}

        <footer className="text-center text-xs text-cream/55">
          Dev-only integration test (blocked in production). Demo rig: NILA © Rigby2D, from the Rigby2D demo projects.
        </footer>
      </div>
    </main>
  );
}
