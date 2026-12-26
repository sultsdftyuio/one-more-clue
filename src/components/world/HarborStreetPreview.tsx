"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "zustand";
import { Ambience, getAudioSettings, Music, play, setAudioSettings, speak, subscribeAudio, unlock } from "@/components/game/audio/sound";
import { cx } from "@/lib/cx";
import type { CastMember } from "@/lib/world/cast";
import { plateToScreen } from "@/lib/world/camera";
import { roomAt, toPlate } from "@/lib/world/geometry";
import { worldOf, type WorldPlate } from "@/lib/world/plates";
import type { Mood } from "@/lib/world/sprites";
import { stairsFrom } from "@/lib/world/steer";
import { createWorldStore, type WorldStore } from "@/lib/world/store";
import {
  activeRewindSightings,
  generateHarborNight,
  HARBOR_REWIND_ROOMS,
  HARBOR_SUSPECTS,
  type HarborClue,
  type HarborSuspectId,
} from "@/lib/world/harborMystery";
import { worldArt } from "./assets";
import {
  HarborCaseBoard,
  HarborClueMarkers,
  HarborCluePopup,
  HarborConfrontationModal,
  HarborGhostTags,
  HarborRewindDeck,
  HarborSolvedModal,
  HarborTruthReplay,
} from "./HarborMysteryUI";
import { SideJobFrame, type Stars } from "./jobs/frame";
import { CoffeeRun, Rewire } from "./jobs/games-a";
import { WatchMonitors } from "./jobs/games-c";
import { WorldCanvas } from "./WorldCanvas";
import { WorldCinematic, type CinematicShot } from "./WorldCinematic";
import { WorldEmoteBubbles, WorldEmoteControls, WorldRoomBanner, type EmotePreset } from "./WorldEmotes";
import { IconButton, roundButton } from "./WorldHud";
import { WorldMinimap } from "./WorldMinimap";
import { WorldPings } from "./WorldPings";
import { WorldRoomTags } from "./WorldRoomTags";
import { WorldTags } from "./WorldTags";
import { WorldContext } from "./useWorld";

type DemoStyle = "nitw" | "cinema";
type MiniGameId = "cctv" | "espresso" | "radio";

type InteractiveProp = {
  id: string;
  label: string;
  icon: string;
  room: string;
  x: number;
  z: number;
  floorZ: number;
  kind: "game" | "toggle" | "toy";
  game?: MiniGameId;
  color: string;
  line: string;
};

const INTERACTIVE_PROPS: InteractiveProp[] = [
  { id: "vinyl", label: "Spin Harbor Jazz", icon: "♫", room: "records", x: 225, z: 120, floorZ: 6, kind: "toy", color: "#FF7AA2", line: "Warm vinyl crackles through the lounge — a clue slip is tucked inside the sleeve." },
  { id: "radio-bay", label: "Patch Signal", icon: "📡", room: "studio", x: 350, z: 375, floorZ: 284, kind: "game", game: "radio", color: "#FF5288", line: "Rewire the broadcast bay to recover last night's 9:10 PM transmission!" },
  { id: "cctv", label: "Check CCTV", icon: "🖥", room: "halden_security", x: 1090, z: 165, floorZ: 6, kind: "game", game: "cctv", color: "#5CE1FF", line: "Scan the six security monitors watching Halden Lobby and Dock Alley." },
  { id: "oven", label: "Stoke Fire", icon: "🔥", room: "bakery", x: 2095, z: 125, floorZ: 6, kind: "toy", color: "#FF9E38", line: "Embers flare bright! Someone burned a torn receipt in the cedar coals." },
  { id: "espresso", label: "Pull Espresso", icon: "☕", room: "bakery", x: 2350, z: 125, floorZ: 6, kind: "game", game: "espresso", color: "#F2B33D", line: "Pull a fresh midnight shot to earn a team Coffee boost!" },
  { id: "lamp", label: "Toggle Lamp", icon: "💡", room: "antiques", x: 2905, z: 125, floorZ: 6, kind: "toggle", color: "#4BF5A2", line: "Click! Emerald light reveals scratched initials underneath the brass lamp base." },
  { id: "piano", label: "Play Chord", icon: "🎹", room: "attic", x: 3010, z: 375, floorZ: 284, kind: "toy", color: "#FFE08A", line: "A haunting minor chord echoes across the rainy attic — one key sticks!" },
];

const BUILDINGS = [
  { id: "records", building: "radio" as const, label: "Harbor FM", tone: "bg-[#FF6E99] text-ink" },
  { id: "halden_lobby", building: "halden" as const, label: "Halden Lab", tone: "bg-[#8FA8E8] text-ink" },
  { id: "bakery", building: "bakery" as const, label: "Bakery", tone: "bg-[#E6A345] text-ink" },
  { id: "antiques", building: "antiques" as const, label: "Antiques", tone: "bg-[#4AD496] text-ink" },
];

const DETECTIVES = [
  { id: "sam", label: "Sam (Cat)" },
  { id: "mei", label: "Mei (Fox)" },
  { id: "ali", label: "Ali (Otter)" },
  { id: "jo", label: "Jo (Raccoon)" },
];

const MOOD_CYCLE: Mood[] = ["idle", "smug", "nervous", "shocked"];

const LOCAL_LINES: Record<string, string[]> = {
  nora: [
    "Nora flicks her headphones off: \"Someone ran past the red ON AIR window at 9:12!\"",
    "Nora leans back smugly: \"My tape deck catches everything on this dock.\"",
    "Nora's feathers ruffle nervously: \"Wait—why was the studio door unlocked?\"",
    "Nora gasps: \"Hold on! That voice on Track 4 isn't me!\"",
  ],
  clara: [
    "Clara adjusts her Halden badge: \"Lab 4's door log shows two entries after midnight.\"",
    "Clara smiles knowingly: \"Nobody gets past my calibration bench unnoticed.\"",
    "Clara glances at the window nervously: \"The power dipped right when the trawler horned.\"",
    "Clara's antlers shoot up: \"Wait—the prototype chip is missing!\"",
  ],
  marco: [
    "Marco dusts flour off his apron: \"Saw a shadow duck behind the pier lamp in the rain!\"",
    "Marco chuckles proudly: \"Best sourdough on the harbour—keeps every detective awake.\"",
    "Marco tugs his neckerchief nervously: \"Someone dropped a wet brass key by my oven...\"",
    "Marco gasps: \"That's Arthur's antique attic key!\"",
  ],
  arthur: [
    "Arthur polishes his brass spectacles: \"My grandfather clock stopped at 11:40 sharp.\"",
    "Arthur taps his pocket watch: \"Every secret in Old Town washes up at my counter.\"",
    "Arthur eyes the emerald lamp nervously: \"I swear the attic piano played on its own!\"",
    "Arthur's owl tufts bristle: \"Someone climbed the stairs while I was locking up!\"",
  ],
};

function harborCast(mine: string): Record<string, CastMember> {
  return {
    sam: { id: "sam", name: "Sam", tag: "Sam", line: "Detective · Midnight Cat", blurb: "Sharp-eyed lead investigator prowling the rainy harbor beat.", me: mine === "sam" },
    mei: { id: "mei", name: "Mei", tag: "Mei", line: "Detective · Red Fox", blurb: "Captures every room detail, reflection, and lighting clue.", me: mine === "mei" },
    ali: { id: "ali", name: "Ali", tag: "Ali", line: "Detective · Coastal Otter", blurb: "Maps every sighting across all four harbor buildings.", me: mine === "ali" },
    jo: { id: "jo", name: "Jo", tag: "Jo", line: "Detective · Harbor Raccoon", blurb: "Checks door logs, studio tapes, and Halden records.", me: mine === "jo" },
    marco: { id: "marco", name: "Marco", tag: "Marco", line: "Harbor Bakery · Bear Baker", suspect: "circle", blurb: "Fresh loaves come out at 9 PM sharp — watches the rainy pier from the brick oven window.", me: false },
    arthur: { id: "arthur", name: "Arthur", tag: "Arthur", line: "Black Cat Antiques · Barn Owl", suspect: "square", blurb: "Collects grandfather clocks, maritime globes, and old harbour keys.", me: false },
    nora: { id: "nora", name: "Nora", tag: "Nora", line: "Harbor FM 99.1 · Raven DJ", suspect: "triangle", blurb: "Hosts the late-night harbour vinyl hour from the upstairs ON AIR booth.", me: false },
    clara: { id: "clara", name: "Clara", tag: "Clara", line: "Halden Lab 4 · Fawn Engineer", suspect: "rectangle", blurb: "Runs late-night robotics calibrations inside Halden Innovation Building.", me: false },
  };
}

const LEFT = new Set(["ArrowLeft", "a", "A"]);
const RIGHT = new Set(["ArrowRight", "d", "D"]);
const UP = new Set(["ArrowUp", "w", "W"]);
const DOWN = new Set(["ArrowDown", "s", "S"]);

/**
 * Floating Night-in-the-Woods-style interactive markers directly over real world props!
 * Click any marker (or walk near & press E) to launch a mini-game, toggle lights, or trigger live world effects.
 */
function WorldPropMarkers({
  plate,
  store,
  nearId,
  lampOn,
  vinylOn,
  onTrigger,
}: {
  plate: WorldPlate;
  store: WorldStore;
  nearId: string | null;
  lampOn: boolean;
  vinylOn: boolean;
  onTrigger: (prop: InteractiveProp) => void;
}) {
  const camera = useStore(store, (s) => s.camera);
  const view = useStore(store, (s) => s.viewport);
  if (!camera || !view.w || !view.h || !Number.isFinite(camera.x) || !Number.isFinite(camera.y) || !Number.isFinite(camera.zoom) || camera.zoom <= 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Live emerald glow toggle overlay right over Black Cat Antiques when lamp is switched! */}
      {(() => {
        const pt = toPlate(plate, 2905, 118);
        const lp = plateToScreen(camera, view, pt.x, pt.y);
        const r = Math.max(40, 145 * plate.pxPerCm * camera.zoom);
        return (
          <div
            className="pointer-events-none absolute rounded-full transition-opacity duration-300"
            style={{
              left: lp.x - r,
              top: lp.y - r,
              width: r * 2,
              height: r * 2,
              opacity: lampOn ? 0.24 : 0,
              background: "radial-gradient(circle, rgba(75,245,162,0.85) 0%, rgba(45,212,133,0.22) 48%, transparent 72%)",
              mixBlendMode: "screen",
            }}
          />
        );
      })()}

      {/* Live spinning vinyl musical aura in Vinyl Lounge */}
      {vinylOn && (() => {
        const pt = toPlate(plate, 225, 145);
        const vp = plateToScreen(camera, view, pt.x, pt.y);
        return (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 animate-bounce font-display text-xl text-[#FF7AA2] [text-shadow:0_2px_8px_rgba(255,82,136,0.9)]"
            style={{ left: vp.x, top: vp.y - 26 }}
          >
            ♪ ♫
          </div>
        );
      })()}

      {/* Interactive world prop pills (always clickable, glow gold with [E] when within reach!) */}
      {INTERACTIVE_PROPS.map((prop) => {
        const wp = toPlate(plate, prop.x, prop.z);
        const pt = plateToScreen(camera, view, wp.x, wp.y);
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null;
        if (pt.x < -80 || pt.x > view.w + 80 || pt.y < -60 || pt.y > view.h + 60) return null;
        const near = prop.id === nearId;
        const zoomedIn = camera.zoom >= 0.22;
        if (!zoomedIn && !near) return null;
        return (
          <button
            key={prop.id}
            type="button"
            onClick={() => onTrigger(prop)}
            style={{ left: pt.x, top: pt.y }}
            className={cx(
              "pointer-events-auto absolute -translate-x-1/2 -translate-y-full flex items-center gap-1.5 rounded-full border-2 border-ink px-2.5 py-1 text-xs font-extrabold shadow-pop-sm transition cursor-pointer",
              near
                ? "scale-105 bg-mustard text-ink animate-bounce"
                : "bg-night/90 text-cream hover:scale-105 hover:bg-cream hover:text-ink",
            )}
          >
            <span>{prop.icon}</span>
            <span>{prop.label}</span>
            {near && <span className="rounded bg-ink px-1 py-0.2 text-[10px] font-black text-mustard">E</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Interactive Playable Demo Switcher — compare BOTH options live in Phaser 4:
 *   - Demo 1: Cohesive Night-in-the-Woods Layered World (matching art language + foreground occluders)
 *   - Demo 2: Painted Direction 1 World + Foreground Cutout Occluders
 * Both demos feature real foreground depth (walk BEHIND counters/desks/lamps!), live interactive props,
 * toggleable lights, reactive animated locals, and real playable side mini-games!
 */
export function HarborStreetPreview() {
  const plate = useMemo(() => worldOf("harbor"), []);
  const [demo, setDemo] = useState<DemoStyle>("nitw");
  const art = useMemo(() => worldArt(demo === "nitw" ? "harbor-nitw" : "harbor"), [demo]);
  const [store] = useState(() => createWorldStore({ me: "sam" }));
  const [mine, setMine] = useState("sam");
  const [remark, setRemark] = useState<{ name: string; line: string; voice?: string } | null>(null);
  const [typedRemark, setTypedRemark] = useState("");
  const [stairs, setStairs] = useState<{ up: boolean; down: boolean }>({ up: false, down: false });
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);
  const [cinematicOpen, setCinematicOpen] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [vinylOn, setVinylOn] = useState(false);
  const [moodIdx, setMoodIdx] = useState<Record<string, number>>({});
  const [audioOn, setAudioOn] = useState(true);

  // Endless Harbor Crime Simulator state (new seeded mystery every Next Night!)
  const [nightNumber, setNightNumber] = useState(1);
  const night = useMemo(() => generateHarborNight(nightNumber), [nightNumber]);
  const [foundIds, setFoundIds] = useState<Set<string>>(() => new Set());
  const [interviewed, setInterviewed] = useState<Set<HarborSuspectId>>(() => new Set());
  const [activeClue, setActiveClue] = useState<HarborClue | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const [confrontOpen, setConfrontOpen] = useState(false);
  const [replayOpen, setReplayOpen] = useState(false);
  const [solvedOpen, setSolvedOpen] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [emotesUsed, setEmotesUsed] = useState(0);
  const startedAt = useRef(Date.now());

  const ready = useStore(store, (s) => s.status.stage === "ready");
  const selected = useStore(store, (s) => s.selected);
  const positions = useStore(store, (s) => s.positions);
  const rewinding = useStore(store, (s) => s.rewind.open);
  const pos = positions[mine];
  const reactTimer = useRef<number | null>(null);

  const sightings = useMemo(
    () => (replayOpen ? night.truthReplaySightings : activeRewindSightings(night, foundIds, interviewed)),
    [replayOpen, night, foundIds, interviewed],
  );

  // Feed live Harbor sightings into the Phaser Rewind ghost engine!
  useEffect(() => {
    store.getState().setRewindMap({ rooms: HARBOR_REWIND_ROOMS, sightings });
  }, [store, sightings]);

  const openingShots = useMemo<CinematicShot[]>(
    () => [
      {
        ms: 2900,
        target: { kind: "whole" },
        kicker: `11:40 PM · RAINY HARBOR OLD TOWN`,
        title: `NIGHT #${night.nightNumber} · ${night.title}`,
        caption: "Rain drums across the four buildings of Cozy Harbor. Another quiet night — until a crime shakes the street.",
        sfx: "foghorn",
      },
      {
        ms: 3400,
        target: { kind: "room", id: night.targetRoom },
        kicker: `CRIME SCENE · ${night.targetBuildingName.toUpperCase()}`,
        caption: night.headline,
        sfx: "cineHit",
      },
      {
        ms: 2600,
        target: { kind: "person", id: mine },
        kicker: "YOUR SHIFT BEGINS",
        caption: "Search for glowing clues, rewind the rainy street to spot alibi clashes, and crack the culprit's lies!",
        voice: mine,
        sfx: "found",
        emote: { sticker: mine, icon: "🔍", label: "Let's go!" },
      },
    ],
    [night, mine],
  );

  const anyModalOpen = Boolean(
    activeGame || activeClue || boardOpen || confrontOpen || solvedOpen || replayOpen || cinematicOpen || rewinding,
  );

  useEffect(() => {
    return () => {
      if (reactTimer.current !== null) window.clearTimeout(reactTimer.current);
    };
  }, []);

  // Wake Web Audio engine cleanly on first user interaction & track sound setting!
  useEffect(() => {
    setAudioOn(getAudioSettings().sound);
    const unsub = subscribeAudio(() => setAudioOn(getAudioSettings().sound));
    const wake = () => {
      unlock();
      Music.want("investigation", 1, "noir");
    };
    window.addEventListener("pointerdown", wake, { once: true });
    window.addEventListener("keydown", wake, { once: true });
    return () => {
      unsub();
      Ambience.set(null);
      Music.want(null);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  // Typewriter reveal + unique character voice blips whenever a dialogue/remark card opens!
  useEffect(() => {
    if (!remark) {
      setTypedRemark("");
      return;
    }
    let idx = 0;
    setTypedRemark("");
    const iv = window.setInterval(() => {
      idx += 2;
      setTypedRemark(remark.line.slice(0, idx));
      if (remark.voice && idx % 4 === 0) speak(remark.voice);
      else if (idx % 6 === 0) play("type");
      if (idx >= remark.line.length) window.clearInterval(iv);
    }, 24);
    return () => window.clearInterval(iv);
  }, [remark]);

  // Reset camera cleanly on demo switch so the user immediately sees Sam close-up with foreground depth!
  useEffect(() => {
    store.getState().setMe(mine);
    if (ready) store.getState().look({ kind: "person", id: mine });
  }, [mine, ready, demo, store]);

  const myAt = useMemo(() => {
    if (!plate) return null;
    const base = plate.people.find((p) => p.id === mine);
    return pos ?? (base ? { x: base.x, z: base.z } : null);
  }, [plate, mine, pos]);

  const nearClue = useMemo(() => {
    if (!myAt) return null;
    return night.clues.find((c) => Math.abs(c.x - myAt.x) < 92 && Math.abs(c.z - myAt.z) < 120) ?? null;
  }, [myAt, night]);

  const nearProp = useMemo(() => {
    if (!myAt) return null;
    return (
      INTERACTIVE_PROPS.find((p) => Math.abs(p.x - myAt.x) < 92 && Math.abs(p.floorZ - myAt.z) < 40) ?? null
    );
  }, [myAt]);

  const nearLocal = useMemo(() => {
    if (!plate || !myAt) return null;
    for (const locId of ["nora", "clara", "marco", "arthur"]) {
      const base = plate.people.find((p) => p.id === locId);
      const locAt = positions[locId] ?? (base ? { x: base.x, z: base.z } : null);
      if (locAt && Math.abs(locAt.x - myAt.x) < 105 && Math.abs(locAt.z - myAt.z) < 40) return locId;
    }
    return null;
  }, [plate, myAt, positions]);

  // Dynamic indoor/outdoor rain & room-tone audio mix! Rain opens up in alleys/pier and muffles indoors.
  useEffect(() => {
    if (!plate || !myAt) return;
    const rid = roomAt(plate, myAt.x, myAt.z);
    const outside = rid === "alley" || rid === "pier" || rid === "lane" || !rid;
    const hum = rid === "halden_security" || rid === "halden_lab4" || rid === "studio" ? 0.55 : outside ? 0.08 : 0.22;
    Ambience.set({ rain: outside ? 0.95 : 0.62, muffle: outside ? 0.08 : 0.78, hum });
  }, [plate, myAt]);

  // Check stairs availability
  useEffect(() => {
    if (!plate || !myAt) return;
    setStairs({ up: Boolean(stairsFrom(plate, myAt, 1)), down: Boolean(stairsFrom(plate, myAt, -1)) });
  }, [plate, myAt]);

  const triggerProp = useCallback(
    (prop: InteractiveProp) => {
      unlock();
      const s = store.getState();
      s.select(null);
      if (prop.kind === "game" && prop.game) {
        play("found");
        setRemark(null);
        setActiveGame(prop.game);
        return;
      }
      if (prop.id === "lamp") {
        play("lampClick");
        setLampOn((v) => !v);
        s.addBurst({ sticker: mine, color: 0x4bf5a2, at: Date.now() });
        setRemark({ name: "Emerald Banker's Lamp", line: !lampOn ? "Click! Emerald light floods the counter, illuminating scratched initials underneath." : "Click! The shop dims — only the grandfather clock pendulum glints in the dark." });
        return;
      }
      if (prop.id === "vinyl") {
        play("vinylCrackle");
        setVinylOn((v) => !v);
        s.addBurst({ sticker: mine, color: 0xff7aa2, at: Date.now() });
        setRemark({ name: prop.label, line: !vinylOn ? prop.line : "Lifted the needle off the Harbour Jazz LP." });
        return;
      }
      play(prop.id === "oven" ? "fireCrackle" : "pianoChord");
      s.addBurst({ sticker: mine, color: prop.id === "oven" ? 0xff9e38 : 0xffe08a, at: Date.now() });
      setRemark({ name: prop.label, line: prop.line });
    },
    [lampOn, vinylOn, mine, store],
  );

  const inspectClue = useCallback(
    (clue: HarborClue) => {
      unlock();
      const s = store.getState();
      s.select(null);
      setRemark(null);
      const isNew = !foundIds.has(clue.id);
      if (isNew) {
        setFoundIds((prev) => new Set(prev).add(clue.id));
        play("found");
        s.addEmote({ by: "me", sticker: mine, icon: clue.icon, label: "Clue!", anim: "cheer", at: Date.now() });
      } else {
        play("tap");
      }
      setActiveClue(clue);
    },
    [foundIds, mine, store],
  );

  const openRewind = useCallback(() => {
    unlock();
    setRemark(null);
    setActiveClue(null);
    setBoardOpen(false);
    const s = store.getState();
    s.select(null);
    s.openRewind(true);
    s.dragRewind(night.crimeMinute, "me", false);
    s.look({ kind: "whole" });
    play("whoosh");
  }, [store, night.crimeMinute]);

  const closeRewind = useCallback(() => {
    const s = store.getState();
    s.openRewind(false);
    s.look({ kind: "person", id: mine });
  }, [store, mine]);

  const startNextNight = useCallback(() => {
    unlock();
    const s = store.getState();
    s.openRewind(false);
    s.select(null);
    for (const sid of ["marco", "arthur", "nora", "clara"]) s.setMood(sid, "idle");
    setSolvedOpen(false);
    setReplayOpen(false);
    setConfrontOpen(false);
    setBoardOpen(false);
    setActiveClue(null);
    setRemark(null);
    setFoundIds(new Set());
    setInterviewed(new Set());
    setMistakes(0);
    setEmotesUsed(0);
    startedAt.current = Date.now();
    setNightNumber((n) => n + 1);
    setCinematicOpen(true);
  }, [store]);

  const talkToLocal = useCallback(
    (locId: string) => {
      unlock();
      const next = ((moodIdx[locId] ?? 0) + 1) % MOOD_CYCLE.length;
      setMoodIdx((m) => ({ ...m, [locId]: next }));
      const s = store.getState();
      s.select(null);
      const suspectId = locId as HarborSuspectId;
      const stmt = night.statements[suspectId];
      if (stmt) {
        setInterviewed((prev) => new Set(prev).add(suspectId));
        const mood: Mood = suspectId === night.culprit ? "nervous" : stmt.witnessTip ? "smug" : "idle";
        s.setMood(locId, mood);
        s.setTalking(locId, Date.now() + 2600);
        s.addBurst({ sticker: locId, color: 0xf2b33d, at: Date.now() });
        play(suspectId === night.culprit ? "emoteSus" : "emoteWave");
        const fullLine = stmt.witnessTip ? `${stmt.alibiLine} — 👁 ${stmt.witnessTip}` : stmt.alibiLine;
        setRemark({ name: `${HARBOR_SUSPECTS[suspectId].name} · Alibi logged`, line: fullLine, voice: locId });
        return;
      }
      const mood = MOOD_CYCLE[next];
      s.setMood(locId, mood);
      s.addBurst({ sticker: locId, color: 0xf2b33d, at: Date.now() });
      play(mood === "shocked" ? "emoteGasp" : mood === "nervous" ? "emoteSus" : "emoteWave");
      const lines = LOCAL_LINES[locId] ?? ["..."];
      setRemark({ name: `${locId.toUpperCase()} · (${mood})`, line: lines[next % lines.length], voice: locId });
    },
    [moodIdx, night, store],
  );

  // Keyboard steering + E interaction
  useEffect(() => {
    if (!plate || anyModalOpen) return;
    const held = new Set<string>();
    const syncDir = () => {
      const l = [...held].some((k) => LEFT.has(k));
      const r = [...held].some((k) => RIGHT.has(k));
      store.getState().setSteer((r ? 1 : 0) - (l ? 1 : 0));
    };
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Shift") {
        store.getState().setRun(true);
        return;
      }
      if (LEFT.has(e.key) || RIGHT.has(e.key)) {
        held.add(e.key);
        setRemark(null);
        syncDir();
        return;
      }
      if (UP.has(e.key)) {
        store.getState().requestClimb(1);
        return;
      }
      if (DOWN.has(e.key)) {
        store.getState().requestClimb(-1);
        return;
      }
      if (e.key === "e" || e.key === "E") {
        if (nearClue) {
          inspectClue(nearClue);
          return;
        }
        if (nearProp) {
          triggerProp(nearProp);
          return;
        }
        if (nearLocal) {
          talkToLocal(nearLocal);
          return;
        }
        if (myAt) {
          const nearLook = plate.looks.find((l) => Math.abs(l.x - myAt.x) < 95 && Math.abs(l.z - myAt.z) < 220);
          if (nearLook) {
            play("tap");
            setRemark({ name: nearLook.name, line: nearLook.line });
          }
        }
      }
      if (e.key === "Escape") {
        setRemark(null);
        store.getState().select(null);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") store.getState().setRun(false);
      if (held.delete(e.key)) syncDir();
    };
    const clearHeld = () => {
      held.clear();
      store.getState().setSteer(0);
      store.getState().setRun(false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", clearHeld);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", clearHeld);
      clearHeld();
    };
  }, [plate, anyModalOpen, nearClue, nearProp, nearLocal, myAt, inspectClue, triggerProp, talkToLocal, store]);

  const sendEmote = (preset: EmotePreset) => {
    unlock();
    setEmotesUsed((n) => n + 1);
    const s = store.getState();
    s.addEmote({ by: "me", sticker: mine, icon: preset.icon, label: preset.label, anim: preset.anim, at: Date.now() });
    // Living Neighborhood Reaction: if you emote near a local, they emotionally AND physically react right back!
    if (nearLocal && preset.reactMood) {
      const loc = nearLocal;
      if (reactTimer.current !== null) window.clearTimeout(reactTimer.current);
      reactTimer.current = window.setTimeout(() => {
        reactTimer.current = null;
        const cur = store.getState();
        cur.setMood(loc, preset.reactMood!);
        cur.addEmote({
          by: loc,
          sticker: loc,
          icon: preset.reactIcon ?? "💬",
          label: preset.reactLine ?? "...",
          anim: preset.reactAnim,
          at: Date.now(),
        });
        speak(loc);
      }, 360);
    }
  };

  const pingHere = () => {
    if (!plate || !myAt) return;
    const rid = roomAt(plate, myAt.x, myAt.z);
    const rname = plate.rooms.find((r) => r.id === rid)?.name;
    store.getState().addPing({ by: "me", spot: null, x: myAt.x, z: myAt.z + 75, at: Date.now(), note: rname ? `Come to ${rname}!` : "Come here!" });
  };

  const cast = useMemo(() => harborCast(mine), [mine]);
  if (!plate || !art) return null;
  const member = selected ? cast[selected] : undefined;

  return (
    <WorldContext.Provider value={store}>
      <div className="fixed inset-0 touch-none overflow-hidden bg-[#0c1226] text-cream select-none">
        <WorldCanvas key={demo} store={store} plate={plate} art={art} />
        {!cinematicOpen && !replayOpen && <WorldRoomTags plate={plate} />}
        {!cinematicOpen && !replayOpen && <WorldTags plate={plate} cast={cast} marks={{}} />}
        {!cinematicOpen && !replayOpen && !rewinding && (
          <WorldPropMarkers plate={plate} store={store} nearId={nearProp?.id ?? null} lampOn={lampOn} vinylOn={vinylOn} onTrigger={triggerProp} />
        )}
        {!cinematicOpen && !replayOpen && (
          <HarborClueMarkers
            plate={plate}
            store={store}
            night={night}
            foundIds={foundIds}
            nearClueId={nearClue?.id ?? null}
            onInspectClue={inspectClue}
          />
        )}
        <HarborGhostTags plate={plate} store={store} />
        <WorldPings plate={plate} view={null} />
        <WorldEmoteBubbles plate={plate} view={null} stickers={{}} />
        {!cinematicOpen && !replayOpen && !rewinding && <WorldRoomBanner plate={plate} mine={mine} />}

        {/* Top Bar: LIVE DEMO 1 vs DEMO 2 SWITCHER + Buildings (with Crime Scene badge!) + Detectives */}
        {!cinematicOpen && !replayOpen && <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
          <div className="flex flex-col items-start gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border-[3px] border-ink bg-night/95 px-2.5 py-1.5 shadow-pop-sm">
              {/* Big Clear Demo 1 / Demo 2 Toggle! */}
              <div className="flex items-center rounded-full border-2 border-ink bg-[#090D1A] p-0.5">
                <button
                  type="button"
                  onClick={() => setDemo("nitw")}
                  className={cx(
                    "rounded-full px-3 py-1 text-xs font-black transition cursor-pointer",
                    demo === "nitw" ? "bg-mustard text-ink shadow-sm" : "text-cream/75 hover:text-cream",
                  )}
                >
                  Demo 1 · Cohesive NITW
                </button>
                <button
                  type="button"
                  onClick={() => setDemo("cinema")}
                  className={cx(
                    "rounded-full px-3 py-1 text-xs font-black transition cursor-pointer",
                    demo === "cinema" ? "bg-teal text-ink shadow-sm" : "text-cream/75 hover:text-cream",
                  )}
                >
                  Demo 2 · Painted Cinema
                </button>
              </div>

              <div className="ml-1 flex flex-wrap items-center gap-1">
                {BUILDINGS.map((b) => {
                  const isCrimeScene = b.building === night.targetBuilding;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        unlock();
                        setRemark(null);
                        store.getState().select(null);
                        store.getState().look({ kind: "room", id: isCrimeScene ? night.targetRoom : b.id });
                      }}
                      className={cx(
                        "relative inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold shadow-pop-sm transition hover:-translate-y-0.5 cursor-pointer",
                        b.tone,
                      )}
                      title={isCrimeScene ? `Crime scene tonight: ${night.title}` : `Jump to ${b.label}`}
                    >
                      {isCrimeScene && <span className="size-2 animate-ping rounded-full bg-coral" aria-hidden="true" />}
                      <span>{b.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <WorldMinimap plate={plate} picture={art.plateMap} mine={mine} />
              <button
                type="button"
                onClick={() => {
                  unlock();
                  setBoardOpen(true);
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-2xl border-[2.5px] border-ink bg-night/95 px-3 py-1.5 text-left text-cream shadow-pop-sm transition hover:bg-[#1e294a] cursor-pointer"
              >
                <span className="text-lg leading-none">{night.missingIcon}</span>
                <div>
                  <p className="text-[10px] font-black tracking-wider text-mustard uppercase">
                    Night #{night.nightNumber} · {foundIds.size}/{night.clues.length} Clues
                  </p>
                  <p className="max-w-[12rem] truncate font-display text-xs leading-tight text-cream">{night.title}</p>
                </div>
              </button>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border-[3px] border-ink bg-night/92 px-2.5 py-1.5 shadow-pop-sm">
            <span className="px-1 text-xs font-extrabold text-cream/70">Play as:</span>
            {DETECTIVES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setMine(d.id)}
                className={cx(
                  "rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-extrabold transition cursor-pointer",
                  mine === d.id ? "bg-mustard text-ink" : "bg-cream/90 text-ink hover:bg-cream",
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </header>}

        {/* Floating Context Action Prompts (Stairs OR Talk to Local!) */}
        {!anyModalOpen && (stairs.up || stairs.down || (nearLocal && !nearProp && !nearClue)) && (
          <div className="pointer-events-auto fixed bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {stairs.up && (
              <button
                type="button"
                onClick={() => store.getState().requestClimb(1)}
                className="rounded-full border-[3px] border-ink bg-teal px-4 py-1.5 font-display text-base text-ink shadow-pop-sm cursor-pointer"
              >
                ▲ W / ↑ Upstairs
              </button>
            )}
            {stairs.down && (
              <button
                type="button"
                onClick={() => store.getState().requestClimb(-1)}
                className="rounded-full border-[3px] border-ink bg-mustard px-4 py-1.5 font-display text-base text-ink shadow-pop-sm cursor-pointer"
              >
                ▼ S / ↓ Downstairs
              </button>
            )}
            {nearLocal && !nearProp && (
              <button
                type="button"
                onClick={() => talkToLocal(nearLocal)}
                className="rounded-full border-[3px] border-ink bg-cream px-4 py-1.5 font-display text-base text-ink shadow-pop-sm cursor-pointer"
              >
                💬 E · Talk to {nearLocal.charAt(0).toUpperCase() + nearLocal.slice(1)}
              </button>
            )}
          </div>
        )}

        {remark && !anyModalOpen && (
          <button
            type="button"
            onClick={() => setRemark(null)}
            className="pointer-events-auto fixed bottom-28 left-1/2 z-30 w-[min(26rem,90vw)] -translate-x-1/2 animate-pop-in rounded-3xl border-[3px] border-ink bg-cream px-4 py-3 text-left text-ink shadow-card"
          >
            <p className="text-[11px] font-black tracking-wider text-ink/55 uppercase">{remark.name}</p>
            <p className="mt-0.5 text-sm font-bold leading-snug">{typedRemark || remark.line}</p>
          </button>
        )}

        {member && !anyModalOpen && (
          <div className="pointer-events-auto fixed bottom-20 left-1/2 z-30 w-[min(24rem,90vw)] -translate-x-1/2 animate-pop-in rounded-3xl border-[3px] border-ink bg-cream p-4 pr-10 text-ink shadow-card">
            <h2 className="font-display text-2xl leading-tight">{member.name}</h2>
            <p className="text-xs font-extrabold text-ink/65">{member.line}</p>
            {"blurb" in member && member.blurb && <p className="mt-1.5 text-sm font-semibold">{member.blurb}</p>}
            {["nora", "clara", "marco", "arthur"].includes(member.id) && (
              <button
                type="button"
                onClick={() => talkToLocal(member.id)}
                className="mt-3 rounded-full border-2 border-ink bg-mustard px-3 py-1 text-xs font-black text-ink cursor-pointer"
              >
                💬 Question {member.name} (changes mood!)
              </button>
            )}
            <button
              type="button"
              onClick={() => store.getState().select(null)}
              className="absolute top-3 right-3 grid size-7 place-items-center rounded-full border-2 border-ink bg-white font-black cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* REAL PLAYABLE SIDE MINI-GAMES LAUNCHED DIRECTLY FROM WORLD PROPS! */}
        {activeGame === "cctv" && (
          <SideJobFrame
            title="Night Watch · CCTV"
            place="Halden Innovation · Security"
            help="lightbulb"
            helpText={() => "Unlocked tonight's Harbor CCTV sighting!"}
            backdrop="bg-[#182438]"
            prompt="Tap each alert on the monitors"
            onFinish={async (_stars: Stars) => {
              const cctvClue = night.clues.find((c) => c.kind === "cctv");
              if (cctvClue) setFoundIds((prev) => new Set(prev).add(cctvClue.id));
              return true;
            }}
            onClose={() => setActiveGame(null)}
          >
            {(done) => <WatchMonitors onDone={done} />}
          </SideJobFrame>
        )}
        {activeGame === "espresso" && (
          <SideJobFrame
            title="Pull an Espresso"
            place="Harbor Bakery & Bistro"
            help="coffee"
            helpText={(stars: Stars) => (stars === 3 ? "Two midnight espressos!" : "A hot espresso!")}
            backdrop="bg-[linear-gradient(#3d1c22,#5c2a30)]"
            prompt="Tap Pour on the golden green zone"
            onFinish={async (_stars: Stars) => true}
            onClose={() => setActiveGame(null)}
          >
            {(done) => <CoffeeRun onDone={done} />}
          </SideJobFrame>
        )}
        {activeGame === "radio" && (
          <SideJobFrame
            title="Patch the Signal"
            place="Harbor FM 99.1 · Studio"
            help="lightbulb"
            helpText={() => "Broadcast restored!"}
            backdrop="bg-[linear-gradient(#121a2a,#241834)]"
            prompt="Tap each tile to turn the cable"
            onFinish={async (_stars: Stars) => true}
            onClose={() => setActiveGame(null)}
          >
            {(done) => <Rewire onDone={done} />}
          </SideJobFrame>
        )}

        {/* Endless Mystery Modals: Clue Card, Case Board, Rewind Deck, Confrontation, Truth Replay & Solved! */}
        {activeClue && (
          <HarborCluePopup clue={activeClue} onClose={() => setActiveClue(null)} onOpenRewind={openRewind} />
        )}
        {boardOpen && (
          <HarborCaseBoard
            night={night}
            foundIds={foundIds}
            interviewed={interviewed}
            onClose={() => setBoardOpen(false)}
            onJumpRoom={(roomId) => store.getState().look({ kind: "room", id: roomId })}
            onOpenRewind={openRewind}
            onOpenSolve={() => setConfrontOpen(true)}
          />
        )}
        {rewinding && !replayOpen && (
          <HarborRewindDeck store={store} night={night} sightingCount={sightings.length} onClose={closeRewind} />
        )}
        {confrontOpen && (
          <HarborConfrontationModal
            night={night}
            foundIds={foundIds}
            onClose={() => setConfrontOpen(false)}
            onSuspectMood={(sid, mood) => {
              store.getState().setMood(sid, mood);
              if (mood === "shocked" || mood === "cracked") {
                store.getState().addEmote({ by: sid, sticker: sid, icon: mood === "cracked" ? "💥" : "😱", label: mood === "cracked" ? "Busted!" : "Wait—!", anim: "gasp", at: Date.now() });
              }
            }}
            onMistake={() => setMistakes((m) => m + 1)}
            onSolved={() => {
              setConfrontOpen(false);
              setReplayOpen(true);
            }}
          />
        )}
        {replayOpen && (
          <HarborTruthReplay
            store={store}
            night={night}
            onDone={() => {
              store.getState().openRewind(false);
              setReplayOpen(false);
              setSolvedOpen(true);
              play("emoteHappy");
            }}
          />
        )}
        {solvedOpen && (
          <HarborSolvedModal
            night={night}
            stats={{
              cluesFound: foundIds.size,
              mistakes,
              emotesUsed,
              seconds: Math.round((Date.now() - startedAt.current) / 1000),
            }}
            onReplayTruth={() => {
              setSolvedOpen(false);
              setReplayOpen(true);
            }}
            onNextNight={startNextNight}
            onKeepExploring={() => {
              setSolvedOpen(false);
              store.getState().look({ kind: "person", id: mine });
            }}
          />
        )}

        {/* Live In-Engine Phaser Opening Cinematic (dynamically adapts to tonight's crime!) */}
        {cinematicOpen && (
          <WorldCinematic
            store={store}
            shots={openingShots}
            onDone={() => {
              setCinematicOpen(false);
              store.getState().look({ kind: "person", id: mine });
            }}
          />
        )}

        {/* Bottom Dock: Camera + Emotes + Mystery Controls + Cinematic + Sound + Touch Walk */}
        {!cinematicOpen && !replayOpen && !rewinding && <footer className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-wrap items-end justify-between gap-2 px-3">
          <div className="pointer-events-auto ml-11 flex flex-wrap items-center gap-2 sm:ml-12">
            <IconButton icon="building" label="Whole 4-building street" onClick={() => store.getState().look({ kind: "whole" })} />
            <IconButton icon="target" label="Follow me" onClick={() => store.getState().look({ kind: "person", id: mine })} />
            <WorldEmoteControls onEmote={sendEmote} onPingHere={pingHere} disabled={anyModalOpen} />
            <button
              type="button"
              onClick={() => {
                unlock();
                setBoardOpen(true);
              }}
              className={cx(roundButton, "w-auto bg-cream px-3 text-xs font-black text-ink hover:bg-mustard")}
              title="Open Case Board & Clues"
            >
              📋 Clues {foundIds.size}/{night.clues.length}
            </button>
            <button
              type="button"
              onClick={openRewind}
              className={cx(roundButton, "w-auto bg-[#8fe3ff] px-3 text-xs font-black text-ink hover:bg-mustard")}
              title="Rewind tonight's street timeline"
            >
              ⏪ Rewind
            </button>
            <button
              type="button"
              onClick={() => {
                unlock();
                setRemark(null);
                setConfrontOpen(true);
              }}
              className={cx(roundButton, "w-auto bg-mustard px-3 text-xs font-black text-ink hover:brightness-105")}
              title="Accuse & confront the culprit"
            >
              ⚖️ Solve
            </button>
            <button
              type="button"
              onClick={() => {
                unlock();
                setRemark(null);
                store.getState().select(null);
                setCinematicOpen(true);
              }}
              className={cx(roundButton, "w-auto bg-coral px-3 text-xs font-black text-cream hover:bg-coral/90")}
              title="Play live in-engine opening cinematic"
            >
              ▶ Intro
            </button>
            <button
              type="button"
              onClick={() => {
                unlock();
                const next = !audioOn;
                setAudioSettings({ sound: next, music: next });
                if (next) play("emoteWave");
              }}
              className={roundButton}
              title={audioOn ? "Mute sound & music" : "Unmute sound & music"}
              aria-label={audioOn ? "Mute sound & music" : "Unmute sound & music"}
            >
              {audioOn ? "🔊" : "🔇"}
            </button>
            <Link href="/world/case-001" title="Compare with Case 001" className={cx(roundButton, "w-auto px-3 text-xs font-extrabold")}>
              Case 001
            </Link>
          </div>

          <div className="pointer-events-auto hidden items-center gap-3 rounded-full border-2 border-ink bg-night/90 px-4 py-1.5 text-xs font-bold text-cream/85 shadow-pop-sm md:flex">
            <span><strong className="text-mustard">A/D</strong> Walk</span>
            <span><strong className="text-mustard">Shift</strong> Sprint</span>
            <span><strong className="text-mustard">W/S</strong> Stairs</span>
            <span><strong className="text-mustard">E / Click</strong> Interact</span>
            <span><strong className="text-mustard">1–8</strong> Emotes</span>
            <span><strong className="text-mustard">Q</strong> Ping</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:hidden">
            <button
              type="button"
              aria-label="Walk left"
              onPointerDown={() => store.getState().setSteer(-1)}
              onPointerUp={() => store.getState().setSteer(0)}
              onPointerLeave={() => store.getState().setSteer(0)}
              onPointerCancel={() => store.getState().setSteer(0)}
              className={roundButton}
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Walk right"
              onPointerDown={() => store.getState().setSteer(1)}
              onPointerUp={() => store.getState().setSteer(0)}
              onPointerLeave={() => store.getState().setSteer(0)}
              onPointerCancel={() => store.getState().setSteer(0)}
              className={roundButton}
            >
              ▶
            </button>
          </div>
        </footer>}
      </div>
    </WorldContext.Provider>
  );
}
