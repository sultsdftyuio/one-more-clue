"use client";

import { playThroughSilentSwitch } from "@/lib/audio-unlock";
import type { ThemeId } from "@/lib/game/types";

/**
 * Every sound in the game, synthesised with the Web Audio API: no files to
 * load or license. Sound effects and music each have an on/off setting kept on
 * this device. Browsers only allow audio after a tap, so `unlock()` runs on
 * taps until the engine is running (see lib/audio-unlock.ts).
 *
 * The mix: sound effects and music feed a master bus, then a gentle compressor
 * glues them, makeup gain brings them up to a normal listening level, and a
 * limiter keeps the loudest moments from clipping on phone speakers.
 */

export type Sfx =
  | "tap"
  | "pin"
  | "found"
  | "match"
  | "miss"
  | "stamp"
  | "wrong"
  | "vote"
  | "chapter"
  | "reveal"
  | "solved"
  | "unsolved"
  | "message"
  | "type"
  | "powerdown"
  | "static"
  | "shutter"
  | "whoosh"
  /** The camera: film winding on after a shot, focus settling, a print coming up in the tray. */
  | "wind"
  | "focus"
  | "develop"
  /** The interrogation room: someone's story giving way. */
  | "crack"
  /** The evidence wall: red string pulled tight on a contradiction, or sagging off two things that agree. */
  | "taut"
  | "slack"
  /** The computer: a password taken, or refused. */
  | "granted"
  | "denied"
  /** The story clock losing time. */
  | "tick"
  /** Something pushed onto every phone. */
  | "spotlight"
  /** The world: footsteps (dry/wet), doors, interactive foley, weather, emotes & cinematics. */
  | "step"
  | "stepWet"
  | "door"
  | "lampClick"
  | "pianoChord"
  | "vinylCrackle"
  | "fireCrackle"
  | "thunder"
  | "foghorn"
  | "emoteWave"
  | "emoteSus"
  | "emoteGasp"
  | "emoteHappy"
  | "cineHit"
  | "ping";

type Settings = { sound: boolean; music: boolean };

const KEY = "omc-audio";
const listeners = new Set<() => void>();
let settings: Settings = { sound: true, music: true };
let loaded = false;

let ctx: AudioContext | null = null;
let master: GainNode;
let sfxBus: GainNode;
/** The synthesised music is written quietly; this brings it up under the effects. */
const MUSIC_TRIM = 2.4;
let musicBus: GainNode;
/** Recorded lines: their own bus, straight into the master, so a voice sits above the music. */
let voiceBus: GainNode;
const VOICE_LEVEL = 0.85;
let noise: AudioBuffer;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    settings = { ...settings, ...JSON.parse(window.localStorage.getItem(KEY) ?? "{}") };
  } catch {}
}

export function getAudioSettings(): Settings {
  load();
  return settings;
}

export function setAudioSettings(next: Partial<Settings>) {
  load();
  settings = { ...settings, ...next };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {}
  music.apply();
  ambience.apply();
  listeners.forEach((l) => l());
}

export function subscribeAudio(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Creates or wakes the audio engine. Call from a tap. */
export function unlock() {
  load();
  if (typeof window === "undefined") return;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    playThroughSilentSwitch();
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 1;
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -22;
    glue.knee.value = 10;
    glue.ratio.value = 3;
    glue.attack.value = 0.006;
    glue.release.value = 0.25;
    const makeup = ctx.createGain();
    makeup.gain.value = 2.2;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    // The limiter can overshoot on sharp hits, so leave a little headroom after it.
    const ceiling = ctx.createGain();
    ceiling.gain.value = 0.8;
    master.connect(glue).connect(makeup).connect(limiter).connect(ceiling).connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 1;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    const musicTrim = ctx.createGain();
    musicTrim.gain.value = MUSIC_TRIM;
    musicBus.connect(musicTrim).connect(master);
    voiceBus = ctx.createGain();
    voiceBus.gain.value = VOICE_LEVEL;
    voiceBus.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else ctx.resume();
    });
  }
  if (ctx.state !== "running" && !document.hidden)
    void ctx.resume().then(
      () => {
        music.apply();
        ambience.apply();
      },
      () => undefined,
    );
  music.apply();
  ambience.apply();
}

/** Whether the audio engine has started and is playing. */
export function audioRunning() {
  return ctx?.state === "running";
}

// ---------------------------------------------------------------------------
// Building blocks

type Tone = { freq: number; type?: OscillatorType; start?: number; length: number; volume?: number; glide?: number; bus?: GainNode };

function tone({ freq, type = "sine", start = 0, length, volume = 0.3, glide, bus = sfxBus }: Tone) {
  if (!ctx) return;
  const dur = Math.max(0.02, length);
  const vol = Math.max(0.0002, volume);
  const f0 = Math.max(20, freq);
  const t = ctx.currentTime + Math.max(0, start);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(bus);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

type Hiss = { start?: number; length: number; volume?: number; from?: number; to?: number; type?: BiquadFilterType; bus?: GainNode };

/** Filtered noise: brushes, clicks, whooshes. */
function hiss({ start = 0, length, volume = 0.2, from = 1200, to = 4000, type = "bandpass", bus = sfxBus }: Hiss) {
  if (!ctx) return;
  const dur = Math.max(0.02, length);
  const vol = Math.max(0.0002, volume);
  const t = ctx.currentTime + Math.max(0, start);
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(Math.max(20, from), t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(bus);
  src.start(t);
  src.stop(t + dur + 0.05);
}

const NOTE = (semitonesFromA4: number) => 440 * 2 ** (semitonesFromA4 / 12);

let lastType = 0;

/** Plays a sound effect, if sound is on. */
export function play(sfx: Sfx) {
  load();
  if (!settings.sound || !ctx || ctx.state !== "running") return;
  switch (sfx) {
    case "tap":
      tone({ freq: 620, glide: 900, length: 0.07, volume: 0.12 });
      break;
    case "step":
      hiss({ length: 0.065, volume: 0.055, from: 420 + Math.random() * 90, to: 180, type: "lowpass" });
      tone({ freq: 92 + Math.random() * 14, glide: 68, length: 0.055, volume: 0.048 });
      break;
    case "stepWet":
      // Rain-puddle boot splash: crisp bright splash burst + low wet thud.
      hiss({ length: 0.11, volume: 0.11, from: 1800 + Math.random() * 500, to: 4200, type: "bandpass" });
      hiss({ start: 0.02, length: 0.08, volume: 0.07, from: 5000, to: 8500, type: "highpass" });
      tone({ freq: 115 + Math.random() * 18, glide: 72, length: 0.06, volume: 0.045 });
      break;
    case "door":
      // Soft wooden doorway latch click + gentle low resonance.
      hiss({ length: 0.03, volume: 0.09, from: 2200, to: 1200 });
      tone({ freq: 140, glide: 88, start: 0.02, length: 0.12, volume: 0.08, type: "triangle" });
      break;
    case "lampClick":
      // Crisp mechanical brass pull-chain switch click!
      tone({ freq: 2400, length: 0.018, volume: 0.14, type: "square" });
      hiss({ start: 0.015, length: 0.035, volume: 0.12, from: 4200, to: 2600 });
      tone({ freq: 1650, start: 0.04, length: 0.022, volume: 0.10, type: "triangle" });
      break;
    case "pianoChord":
      // Moody resonant noir D-minor-9th chord echoing in the attic!
      [-19, -12, -7, -4, 3].forEach((n, i) =>
        tone({ freq: NOTE(n + 12), type: "triangle", start: i * 0.055, length: 1.45, volume: 0.095 - i * 0.008 }),
      );
      break;
    case "vinylCrackle":
      // Warm needle drop + dusty lounge jazz chord.
      hiss({ length: 0.22, volume: 0.09, from: 3200, to: 6500, type: "highpass" });
      [-16, -12, -7, -2].forEach((n, i) => tone({ freq: NOTE(n + 12), type: "sine", start: 0.08 + i * 0.03, length: 0.85, volume: 0.08 }));
      break;
    case "fireCrackle":
      // Warm roaring cedar bread oven ember crackles.
      hiss({ length: 0.28, volume: 0.12, from: 500, to: 1800, type: "bandpass" });
      [0.03, 0.11, 0.19].forEach((st) => hiss({ start: st, length: 0.03, volume: 0.16, from: 4500, to: 7200, type: "highpass" }));
      tone({ freq: 105, glide: 65, length: 0.22, volume: 0.09 });
      break;
    case "thunder":
      // Distant coastal storm rumble following a lightning flash.
      hiss({ length: 1.9, volume: 0.14, from: 260, to: 95, type: "lowpass" });
      tone({ freq: 62, glide: 34, length: 1.6, volume: 0.16, type: "triangle" });
      break;
    case "foghorn":
      // Haunting low distant harbor foghorn over the misty bay.
      tone({ freq: 82.4, glide: 79.5, length: 2.2, volume: 0.11, type: "sawtooth" });
      tone({ freq: 123.5, glide: 119.5, start: 0.06, length: 2.0, volume: 0.07, type: "triangle" });
      hiss({ length: 2.0, volume: 0.03, from: 320, to: 220, type: "lowpass" });
      break;
    case "emoteWave":
      tone({ freq: NOTE(7), type: "triangle", length: 0.11, volume: 0.14 });
      tone({ freq: NOTE(12), type: "triangle", start: 0.08, length: 0.16, volume: 0.14 });
      break;
    case "emoteSus":
      // Sly noir eyebrows-raised chromatic slide!
      tone({ freq: NOTE(2), glide: NOTE(1), type: "triangle", length: 0.22, volume: 0.14 });
      tone({ freq: NOTE(-5), start: 0.12, length: 0.28, volume: 0.11, type: "sine" });
      break;
    case "emoteGasp":
      // Quick startled rising stinger!
      tone({ freq: NOTE(5), glide: NOTE(16), type: "triangle", length: 0.16, volume: 0.16 });
      hiss({ length: 0.08, volume: 0.08, from: 2800, to: 5200 });
      break;
    case "emoteHappy":
      [7, 11, 14, 19].forEach((n, i) => tone({ freq: NOTE(n), type: "triangle", start: i * 0.05, length: 0.22, volume: 0.13 }));
      break;
    case "cineHit":
      // Deep cinema letterbox swell + vibraphone shimmer.
      tone({ freq: 58, glide: 44, length: 1.5, volume: 0.26, type: "triangle" });
      [-12, -5, 0, 7].forEach((n, i) => tone({ freq: NOTE(n + 12), type: "sine", start: 0.12 + i * 0.08, length: 1.3, volume: 0.075 }));
      hiss({ length: 0.8, volume: 0.06, from: 350, to: 1800, type: "lowpass" });
      break;
    case "ping":
      tone({ freq: NOTE(19), type: "triangle", length: 0.14, volume: 0.16 });
      tone({ freq: NOTE(26), type: "triangle", start: 0.09, length: 0.22, volume: 0.14 });
      break;
    case "pin":
      tone({ freq: 523, type: "triangle", length: 0.12, volume: 0.25 });
      tone({ freq: 784, type: "triangle", start: 0.06, length: 0.16, volume: 0.22 });
      break;
    case "found":
      [0, 4, 7, 12].forEach((n, i) => tone({ freq: NOTE(15 + n), type: "triangle", start: i * 0.07, length: 0.35, volume: 0.18 }));
      hiss({ start: 0.05, length: 0.4, volume: 0.05, from: 6000, to: 9000, type: "highpass" });
      break;
    case "match":
      hiss({ length: 0.35, volume: 0.12, from: 800, to: 5000 });
      tone({ freq: 988, start: 0.3, length: 0.18, volume: 0.22 });
      tone({ freq: 1319, start: 0.42, length: 0.3, volume: 0.22 });
      break;
    case "miss":
      tone({ freq: 220, glide: 140, length: 0.18, volume: 0.18 });
      break;
    case "stamp":
      hiss({ length: 0.12, volume: 0.5, from: 400, to: 200, type: "lowpass" });
      tone({ freq: 110, glide: 55, length: 0.25, volume: 0.5 });
      break;
    case "wrong":
      tone({ freq: 150, type: "square", length: 0.16, volume: 0.12 });
      tone({ freq: 140, type: "square", start: 0.2, length: 0.28, volume: 0.12 });
      break;
    case "vote":
      tone({ freq: 880, length: 0.6, volume: 0.15 });
      tone({ freq: 1320, start: 0.02, length: 0.5, volume: 0.08 });
      break;
    case "message":
      tone({ freq: 1175, length: 0.09, volume: 0.15 });
      tone({ freq: 1568, start: 0.1, length: 0.14, volume: 0.15 });
      break;
    case "type": {
      // Typewriter clicks, thinned out so long lines don't rattle.
      const now = ctx.currentTime;
      if (now - lastType < 0.045) return;
      lastType = now;
      hiss({ length: 0.025, volume: 0.06, from: 3000, to: 2500 });
      break;
    }
    case "chapter":
      [
        [-9, -5, -2],
        [-7, -3, 0],
        [-4, 0, 3],
      ].forEach((chord, i) =>
        chord.forEach((n) => tone({ freq: NOTE(n), type: "sawtooth", start: i * 0.22, length: i === 2 ? 1.1 : 0.3, volume: 0.06 })),
      );
      hiss({ start: 0.44, length: 0.6, volume: 0.06, from: 2000, to: 8000, type: "highpass" });
      break;
    case "solved":
      // A bright fanfare: Bb major climbing, a brass chord and a cymbal.
      [1, 5, 8, 13].forEach((n, i) => tone({ freq: NOTE(n), type: "triangle", start: i * 0.12, length: 0.5, volume: 0.2 }));
      [1, 5, 8, 13].forEach((n) => tone({ freq: NOTE(n - 12), type: "sawtooth", start: 0.5, length: 1.4, volume: 0.05 }));
      hiss({ start: 0.5, length: 1.6, volume: 0.12, from: 6000, to: 9000, type: "highpass" });
      tone({ freq: NOTE(-23), start: 0.5, length: 1.2, volume: 0.35 });
      break;
    case "unsolved":
      // A slow chromatic fall and a low thud.
      [0, -1, -2, -3].forEach((n, i) => tone({ freq: NOTE(n - 5), type: "sawtooth", start: i * 0.32, length: i === 3 ? 1.4 : 0.34, volume: 0.06 }));
      tone({ freq: 70, glide: 40, start: 1.0, length: 0.8, volume: 0.4 });
      break;
    case "powerdown":
      // The lights die: a hum sliding to nothing, then a thunk.
      tone({ freq: 220, glide: 30, length: 0.9, volume: 0.18, type: "sawtooth" });
      tone({ freq: 60, start: 0.85, length: 0.3, volume: 0.4 });
      break;
    case "static":
      hiss({ length: 0.9, volume: 0.22, from: 2000, to: 3500 });
      break;
    case "shutter":
      tone({ freq: 1800, length: 0.02, volume: 0.2 });
      hiss({ start: 0.02, length: 0.08, volume: 0.2, from: 3000, to: 1500 });
      break;
    case "whoosh":
      hiss({ length: 0.7, volume: 0.1, from: 300, to: 1200, type: "lowpass" });
      break;
    case "wind":
      // A ratchet: three quick teeth, then the lever settling.
      [0, 0.05, 0.1].forEach((start) => hiss({ start, length: 0.03, volume: 0.16, from: 2600, to: 1800 }));
      tone({ freq: 300, glide: 240, start: 0.14, length: 0.08, volume: 0.08, type: "triangle" });
      break;
    case "focus":
      tone({ freq: 2093, length: 0.05, volume: 0.07 });
      tone({ freq: 2093, start: 0.08, length: 0.05, volume: 0.07 });
      break;
    case "develop":
      // Chemistry fizzing in the tray, then the picture arriving.
      hiss({ length: 1.1, volume: 0.06, from: 4000, to: 9000, type: "highpass" });
      [0, 7, 12].forEach((n, i) => tone({ freq: NOTE(n + 3), type: "sine", start: 0.5 + i * 0.09, length: 0.6, volume: 0.1 }));
      break;
    case "crack":
      // A sharp split, a falling note, and a thump in the chest.
      hiss({ length: 0.09, volume: 0.45, from: 5000, to: 1200 });
      tone({ freq: 880, glide: 220, start: 0.03, length: 0.35, volume: 0.16, type: "sawtooth" });
      tone({ freq: 90, glide: 45, start: 0.05, length: 0.4, volume: 0.45 });
      break;
    case "taut":
      // A plucked string pulled tight: it rises as it tightens, then rings.
      tone({ freq: 196, glide: 392, length: 0.18, volume: 0.16, type: "sawtooth" });
      tone({ freq: 392, start: 0.17, length: 0.7, volume: 0.14, type: "triangle" });
      tone({ freq: 784, start: 0.17, length: 0.45, volume: 0.05, type: "triangle" });
      break;
    case "slack":
      tone({ freq: 220, glide: 98, length: 0.45, volume: 0.12, type: "triangle" });
      hiss({ start: 0.38, length: 0.12, volume: 0.12, from: 600, to: 300, type: "lowpass" });
      break;
    case "granted":
      [0, 4, 7, 12, 16].forEach((n, i) => tone({ freq: NOTE(n + 3), type: "square", start: i * 0.055, length: 0.12, volume: 0.06 }));
      tone({ freq: NOTE(15), type: "triangle", start: 0.3, length: 0.5, volume: 0.12 });
      break;
    case "denied":
      tone({ freq: 196, type: "square", length: 0.12, volume: 0.08 });
      tone({ freq: 185, type: "square", start: 0.16, length: 0.22, volume: 0.08 });
      break;
    case "tick":
      // Tick, tock, and a low bell for the time that's gone.
      hiss({ length: 0.025, volume: 0.2, from: 3500, to: 3000 });
      hiss({ start: 0.22, length: 0.025, volume: 0.16, from: 2400, to: 2000 });
      tone({ freq: NOTE(-17), start: 0.4, length: 0.9, volume: 0.12, type: "triangle" });
      tone({ freq: NOTE(-5), start: 0.4, length: 0.6, volume: 0.04 });
      break;
    case "spotlight":
      hiss({ length: 0.4, volume: 0.08, from: 400, to: 2400, type: "lowpass" });
      tone({ freq: 1568, start: 0.25, length: 0.4, volume: 0.1 });
      tone({ freq: 2093, start: 0.33, length: 0.5, volume: 0.07 });
      break;
    case "reveal":
      hiss({ length: 1.4, volume: 0.1, from: 300, to: 6000 });
      tone({ freq: 55, start: 1.35, length: 1.2, volume: 0.5 });
      [-21, -14, -9, -5].forEach((n) => tone({ freq: NOTE(n), type: "sawtooth", start: 1.35, length: 1.6, volume: 0.05 }));
      break;
  }
}

let lastSpoke = 0;

/** A steady number from a name, so each character always sounds the same. */
function voiceSeed(who: string) {
  return [...who].reduce((hash, ch) => Math.imul(hash ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
}

/**
 * A character talking: a short voiced blip under their words, pitched and
 * coloured by who they are, so every suspect has their own voice. Call it as
 * the text types on; it thins itself out.
 */
export function speak(who: string) {
  load();
  if (!settings.sound || !ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;
  if (now - lastSpoke < 0.07) return;
  lastSpoke = now;
  const seed = voiceSeed(who);
  const base = 110 + (seed % 170);
  const shape: OscillatorType[] = ["triangle", "square", "sawtooth", "triangle"];
  const type = shape[(seed >> 8) % shape.length];
  const freq = base * (0.92 + Math.random() * 0.18);
  const osc = ctx.createOscillator();
  const formant = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * (0.82 + ((seed >> 4) % 10) / 100), now + 0.07);
  formant.type = "bandpass";
  formant.frequency.value = 700 + ((seed >> 12) % 900);
  formant.Q.value = 1.4;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(type === "triangle" ? 0.22 : 0.13, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
  osc.connect(formant).connect(gain).connect(sfxBus);
  osc.start(now);
  osc.stop(now + 0.1);
}

// ---------------------------------------------------------------------------
// Recorded lines

const voices = new Map<string, Promise<AudioBuffer | null>>();
let speakingNow: { source: AudioBufferSourceNode; src: string } | null = null;

/** Fetches and decodes a recorded line once. Null if it can't be had, and then the caller falls back to the blips. */
function voiceBuffer(src: string) {
  let pending = voices.get(src);
  if (!pending && ctx) {
    const engine = ctx;
    pending = fetch(src)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => engine.decodeAudioData(data))
      .catch(() => {
        voices.delete(src);
        return null;
      });
    voices.set(src, pending);
  }
  return pending ?? Promise.resolve(null);
}

/** Starts fetching a recorded line, so it plays the moment it's needed. */
export function preloadVoice(src: string) {
  load();
  if (settings.sound && ctx) void voiceBuffer(src);
}

/**
 * Plays a recorded line in place of the blips, stopping any line already playing, and dips the
 * music under it. `isCurrent` is asked again once the file has loaded, so a line that's been
 * skipped meanwhile stays quiet. Resolves true if it plays.
 */
export async function playVoice(src: string, isCurrent: () => boolean = () => true): Promise<boolean> {
  load();
  if (!settings.sound || !ctx || ctx.state !== "running") return false;
  const buffer = await voiceBuffer(src);
  if (!buffer || !ctx || !isCurrent()) return false;
  stopVoice();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(voiceBus);
  source.onended = () => {
    if (speakingNow?.source !== source) return;
    speakingNow = null;
    music.speaking(false);
  };
  speakingNow = { source, src };
  music.speaking(true);
  source.start();
  return true;
}

/** Stops the line that's playing, or only `src` if it's the one playing. */
export function stopVoice(src?: string) {
  const now = speakingNow;
  if (!now || (src && now.src !== src)) return;
  speakingNow = null;
  try {
    now.source.stop();
  } catch {}
  music.speaking(false);
}

/** One moment of a tape recording, synthesised. Plays for about `seconds`. */
export function playTape(sound: import("@/lib/game/types").TapeSound) {
  load();
  if (!settings.sound || !ctx || ctx.state !== "running") return;
  switch (sound) {
    case "speech":
      // A murmur of voices: bursts of filtered noise, like words under tape hiss.
      for (let i = 0; i < 6; i++) hiss({ start: i * 0.2, length: 0.16, volume: 0.07, from: 500 + Math.random() * 400, to: 900, bus: sfxBus });
      break;
    case "music":
      [0, 4, 7, 4].forEach((n, i) => tone({ freq: NOTE(n - 5), type: "triangle", start: i * 0.25, length: 0.3, volume: 0.1 }));
      break;
    case "jingle":
      [3, 7, 10, 15].forEach((n, i) => tone({ freq: NOTE(n), type: "square", start: i * 0.11, length: 0.25, volume: 0.06 }));
      [3, 7, 10].forEach((n) => tone({ freq: NOTE(n), type: "sawtooth", start: 0.45, length: 0.7, volume: 0.04 }));
      break;
    case "static":
      hiss({ length: 1.2, volume: 0.12, from: 2000, to: 3500 });
      break;
    case "click":
      tone({ freq: 1800, length: 0.02, volume: 0.25 });
      hiss({ length: 0.04, volume: 0.15, from: 4000, to: 3000 });
      break;
    case "creak":
      tone({ freq: 110, glide: 160, type: "sawtooth", length: 0.45, volume: 0.05 });
      break;
    case "breath":
      hiss({ length: 0.7, volume: 0.06, from: 500, to: 700, type: "lowpass" });
      break;
    case "beep":
      tone({ freq: 1046, length: 0.1, volume: 0.15 });
      tone({ freq: 1046, start: 0.16, length: 0.1, volume: 0.15 });
      break;
    case "door":
      tone({ freq: 80, glide: 50, length: 0.25, volume: 0.4 });
      tone({ freq: 1400, start: 0.22, length: 0.03, volume: 0.15 });
      break;
    case "silence":
      break;
  }
}

// ---------------------------------------------------------------------------
// Music: generated tracks for each part of a case, crossfading between them.

export type Track = "lobby" | "briefing" | "investigation" | "solved" | "unsolved";

/** What a track's player gets for each beat. `at` is seconds from now. */
type BeatInfo = { at: number; beat: number; bar: number; chord: number[]; intensity: number; spb: number; per: number };
/** `beatsPerBar` defaults to 4; the waltzes use 3. */
type TrackDef = { bpm: number; level: number; beatsPerBar?: number; bars: number[][]; play: (b: BeatInfo) => void };

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** Instruments, all on the music bus. Notes are semitones from A4. */
const inst = {
  pad(notes: number[], at: number, length: number, volume = 0.022, soft = false) {
    notes.forEach((n) => {
      tone({ freq: NOTE(n), type: soft ? "sine" : "sawtooth", start: at, length, volume: soft ? volume * 1.6 : volume, bus: musicBus });
      tone({ freq: NOTE(n) * 1.004, type: "triangle", start: at, length, volume: volume * 1.3, bus: musicBus });
    });
  },
  bass(n: number, at: number, length: number, volume = 0.22) {
    tone({ freq: NOTE(n - 12), type: "triangle", start: at, length, volume, bus: musicBus });
  },
  /** Vibraphone: two sines a hair apart, so it shimmers. */
  vibes(n: number, at: number, volume = 0.05) {
    tone({ freq: NOTE(n), start: at, length: 1.3, volume, bus: musicBus });
    tone({ freq: NOTE(n) * 1.006, start: at, length: 1.1, volume: volume * 0.6, bus: musicBus });
  },
  /** Glassy celesta for the mysterious intro. */
  celesta(n: number, at: number, volume = 0.035) {
    tone({ freq: NOTE(n), type: "triangle", start: at, length: 0.7, volume, bus: musicBus });
    tone({ freq: NOTE(n + 12), start: at, length: 0.35, volume: volume * 0.45, bus: musicBus });
  },
  piano(n: number, at: number, volume = 0.05) {
    tone({ freq: NOTE(n), type: "triangle", start: at, length: 0.6, volume, bus: musicBus });
  },
  drone(n: number, at: number, length: number) {
    tone({ freq: NOTE(n), start: at, length, volume: 0.07, bus: musicBus });
    tone({ freq: NOTE(n + 12), start: at, length, volume: 0.02, bus: musicBus });
  },
  brush: (at: number, volume = 0.05) => hiss({ start: at, length: 0.12, volume, from: 5000, to: 7000, type: "highpass", bus: musicBus }),
  snare: (at: number, volume = 0.04) => hiss({ start: at, length: 0.2, volume, from: 3000, to: 4000, bus: musicBus }),
  kick: (at: number, volume = 0.3) => tone({ freq: 70, glide: 40, start: at, length: 0.18, volume, bus: musicBus }),
};

/** Swung eighth: the offbeat lands two-thirds through the beat. */
const SWING = 0.66;
const offbeat = (at: number, spb: number) => at + (Math.random() < 0.5 ? 0 : spb * SWING);

/** The noir set: Case 001 and any case without a theme. */
const NOIR: Record<Track, TrackDef> = {
  // A relaxed detective-lounge swing in F while people gather.
  lobby: {
    bpm: 112,
    level: 0.17,
    bars: [
      [-16, -12, -7, -2, 3], // F6/9
      [-19, -16, -12, -5, -4], // Dm9
      [-14, -11, -7, -4, 0], // Gm9
      [-21, -11, -5, 0, 5], // C13
    ],
    play({ at, beat, chord, spb }) {
      if (beat === 0) inst.pad(chord.slice(1), at, spb * 4, 0.016);
      const root = chord[0];
      inst.bass([root, root + 4, root + 7, root + 9][beat], at, spb * 0.85, 0.2);
      inst.brush(at + spb * SWING, 0.04);
      if (beat % 2 === 1) inst.snare(at, 0.035);
      if (Math.random() < 0.4) inst.vibes(pick([-4, -2, 0, 3, 5, 8, 10]) + 12, offbeat(at, spb), 0.045);
    },
  },
  // Slow and mysterious: a low drone, sustained chords and a glassy arpeggio. No drums.
  briefing: {
    bpm: 64,
    level: 0.2,
    bars: [
      [-19, -12, -5, -4], // Dm(add9)
      [-23, -16, -12, -7], // Bbmaj7
      [-26, -19, -11, 0], // Gm(add9)
      [-24, -17, -14, -7], // A7sus
    ],
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        inst.pad(chord.slice(1), at, spb * 4.2, 0.018, true);
        inst.drone(-31, at, spb * 4.2);
      }
      const tones = chord.slice(1).map((n) => n + 24);
      inst.celesta(tones[(beat * 2) % tones.length], at);
      inst.celesta(tones[(beat * 2 + 1) % tones.length], at + spb / 2, 0.028);
    },
  },
  // Noir jazz in D minor that grows with each chapter: brushes from chapter 2, piano in the last.
  investigation: {
    bpm: 84,
    level: 0.22,
    bars: [
      [-19, -12, -7, -4, 3], // Dm9
      [-23, -14, -11, -7, -2], // Bbmaj7
      [-14, -11, -7, -4, 1], // Gm7
      [-12, -8, -5, -2, 1], // A7
    ],
    play({ at, beat, chord, intensity, spb }) {
      if (beat === 0) inst.pad(chord.slice(1), at, spb * 4);
      const root = chord[0];
      inst.bass([root, root + 7, root + 3, root + 5][beat], at, spb * 0.9);
      if (intensity >= 2) {
        inst.brush(at + spb * SWING);
        if (beat % 2 === 1) inst.snare(at);
      }
      if (intensity >= 3 && Math.random() < 0.45) inst.piano(pick([-7, -5, -4, -2, 0, 1, 3, 5, 7, 8]) + 12, offbeat(at, spb));
    },
  },
  // Case closed: a warm, bright swing in Bb.
  solved: {
    bpm: 104,
    level: 0.18,
    bars: [
      [-23, -7, -4, 0], // Bbmaj7
      [-26, -11, -7, 0], // Gm9
      [-21, -6, -2, 1], // Cm9
      [-28, -6, 0, 5], // F13
    ],
    play({ at, beat, chord, spb }) {
      if (beat === 0) inst.pad(chord.slice(1), at, spb * 4, 0.016);
      const root = chord[0];
      inst.bass([root, root + 4, root + 7, root + 10][beat], at, spb * 0.85, 0.2);
      inst.brush(at + spb * SWING, 0.045);
      if (beat % 2 === 1) inst.snare(at, 0.04);
      if (Math.random() < 0.55) inst.vibes(pick([1, 3, 5, 8, 10, 13]) + 12, offbeat(at, spb), 0.05);
    },
  },
  // The culprit got away, or you gave up: slow and melancholy.
  unsolved: {
    bpm: 58,
    level: 0.2,
    bars: [
      [-19, -12, -7, -4], // Dm
      [-23, -12, -7, -4], // Bbmaj7
      [-26, -11, -7, -5], // Gm6
      [-24, -14, -8, 1], // A7b9
    ],
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        inst.pad(chord.slice(1), at, spb * 4, 0.016, true);
        inst.bass(chord[0], at, spb * 3.5, 0.18);
      }
      if (Math.random() < 0.3) inst.piano(pick([-7, -5, -4, -2, 0, 1, 4]), at, 0.045);
    },
  },
};

// ----- Radio (Case 002): late-night synth funk in A minor -------------------

const synth = (n: number, at: number, length: number, volume = 0.05, type: OscillatorType = "square") =>
  tone({ freq: NOTE(n), type, start: at, length, volume, bus: musicBus });
const gated = (at: number, volume = 0.07) => hiss({ start: at, length: 0.16, volume, from: 1800, to: 1200, bus: musicBus });
const hat = (at: number, volume = 0.02) => hiss({ start: at, length: 0.035, volume, from: 8000, to: 9000, type: "highpass", bus: musicBus });
const radioStatic = (at: number, length: number, volume = 0.02) => hiss({ start: at, length, volume, from: 2500, to: 3200, type: "lowpass", bus: musicBus });

const RADIO_MINOR = [
  [-24, -12, -9, -5, -2], // Am7
  [-28, -16, -12, -9, -5], // Fmaj7
  [-31, -19, -16, -12, -9], // Dm7
  [-29, -17, -13, -10, -7], // E7
];
const RADIO_MAJOR = [
  [-21, -9, -5, -2], // C
  [-24, -12, -9, -5], // Am
  [-28, -16, -12, -9], // F
  [-26, -14, -10, -7], // G
];

/** Octave-jumping synth bass, drum machine, and an arpeggio once things heat up. */
function radioGroove({ at, beat, chord, intensity, spb }: BeatInfo) {
  if (beat === 0) inst.pad(chord.slice(1), at, spb * 4, 0.012, true);
  const root = chord[0];
  synth(root, at, spb * 0.4, 0.06, "sawtooth");
  synth(root + 12, at + spb / 2, spb * 0.3, 0.05, "sawtooth");
  if (beat % 2 === 0) inst.kick(at, 0.26);
  else gated(at);
  if (intensity >= 2) {
    hat(at + spb / 2);
    if (intensity >= 3) [0.25, 0.75].forEach((f) => hat(at + spb * f, 0.012));
  }
  if (intensity >= 3) {
    const tones = chord.slice(1).map((n) => n + 24);
    for (let k = 0; k < 4; k++) synth(tones[(beat * 4 + k) % tones.length], at + (k * spb) / 4, spb / 5, 0.014);
  }
}

const RADIO: Record<Track, TrackDef> = {
  lobby: { bpm: 100, level: 0.14, bars: RADIO_MINOR, play: (b) => radioGroove({ ...b, intensity: 1 }) },
  // On-air silence: a soft pad, a slow arpeggio and a bed of static.
  briefing: {
    bpm: 76,
    level: 0.18,
    bars: RADIO_MINOR,
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        inst.pad(chord.slice(1), at, spb * 4, 0.014, true);
        radioStatic(at, spb * 1.5);
      }
      synth(chord.slice(1)[beat % (chord.length - 1)] + 12, at, spb * 0.8, 0.018);
    },
  },
  investigation: { bpm: 104, level: 0.17, bars: RADIO_MINOR, play: radioGroove },
  solved: { bpm: 112, level: 0.17, bars: RADIO_MAJOR, play: (b) => radioGroove({ ...b, intensity: 3 }) },
  unsolved: {
    bpm: 66,
    level: 0.18,
    bars: RADIO_MINOR,
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        inst.pad(chord.slice(1), at, spb * 4, 0.014, true);
        radioStatic(at, spb * 3, 0.03);
      }
      if (Math.random() < 0.3) synth(pick(chord.slice(1)) + 12, at, spb, 0.016);
    },
  },
};

// ----- Bistro (Case 003): a French café waltz in E minor ---------------------

/** Accordion: a square and a sawtooth tuned a hair apart, the musette wobble. */
function accordion(notes: number[], at: number, length: number, volume = 0.018) {
  notes.forEach((n) => {
    tone({ freq: NOTE(n), type: "square", start: at, length, volume, bus: musicBus });
    tone({ freq: NOTE(n) * 1.008, type: "sawtooth", start: at, length, volume: volume * 0.55, bus: musicBus });
  });
}

const BISTRO_MINOR = [
  [-29, -17, -14, -10], // Em
  [-24, -12, -9, -5], // Am
  [-22, -10, -6, -3], // B7
  [-29, -17, -14, -10], // Em
];
const BISTRO_MAJOR = [
  [-26, -14, -10, -7], // G
  [-21, -9, -5, -2], // C
  [-31, -19, -15, -12], // D7
  [-26, -14, -10, -7], // G
];
const E_HARMONIC_MINOR = [-5, -3, -2, 0, 2, 3, 6, 7]; // E F# G A B C D# E

/** Oom-pah-pah: bass on one, accordion chords on two and three, a tune from chapter 2. */
function waltz({ at, beat, chord, intensity, spb }: BeatInfo) {
  if (beat === 0) inst.bass(chord[0], at, spb * 0.9, 0.2);
  else accordion(chord.slice(1).map((n) => n + 12), at, spb * 0.55, 0.012);
  if (intensity >= 2 && Math.random() < 0.65) accordion([pick(E_HARMONIC_MINOR) + 12], at, spb * 0.9, 0.016);
  if (intensity >= 3 && beat !== 0) inst.piano(pick(chord.slice(1)) + 24, at + spb / 2, 0.03);
}

const BISTRO: Record<Track, TrackDef> = {
  lobby: { bpm: 140, level: 0.14, beatsPerBar: 3, bars: BISTRO_MAJOR, play: (b) => waltz({ ...b, intensity: 2 }) },
  // Candlelight: held accordion chords and a slow, lonely tune.
  briefing: {
    bpm: 84,
    level: 0.17,
    beatsPerBar: 3,
    bars: BISTRO_MINOR,
    play({ at, beat, chord, spb }) {
      if (beat === 0) accordion(chord.slice(1), at, spb * 3, 0.01);
      if (beat !== 1 && Math.random() < 0.7) accordion([pick(E_HARMONIC_MINOR) + 12], at, spb * 1.1, 0.014);
    },
  },
  investigation: { bpm: 156, level: 0.15, beatsPerBar: 3, bars: BISTRO_MINOR, play: waltz },
  solved: { bpm: 168, level: 0.15, beatsPerBar: 3, bars: BISTRO_MAJOR, play: (b) => waltz({ ...b, intensity: 3 }) },
  unsolved: {
    bpm: 72,
    level: 0.17,
    beatsPerBar: 3,
    bars: BISTRO_MINOR,
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        accordion(chord.slice(1), at, spb * 3, 0.009);
        inst.bass(chord[0], at, spb * 2.8, 0.15);
      }
      if (Math.random() < 0.25) accordion([pick(E_HARMONIC_MINOR)], at, spb * 1.5, 0.012);
    },
  },
};

// ----- Frost (Case 004): a music-box waltz in B minor, wind and sleigh bells --

/** A music box: a pure tone with a faint metallic octave on top. */
function musicBox(n: number, at: number, volume = 0.04) {
  tone({ freq: NOTE(n), start: at, length: 1.1, volume, bus: musicBus });
  tone({ freq: NOTE(n) * 2.01, start: at, length: 0.35, volume: volume * 0.3, bus: musicBus });
}
const wind = (at: number, length: number, volume = 0.03) => hiss({ start: at, length, volume, from: 350, to: 750, type: "lowpass", bus: musicBus });
const bells = (at: number) => [0, 0.05].forEach((d) => hiss({ start: at + d, length: 0.07, volume: 0.022, from: 7000, to: 9500, type: "highpass", bus: musicBus }));

const FROST_MINOR = [
  [-22, -10, -7, -3], // Bm
  [-26, -14, -10, -7], // G
  [-31, -19, -15, -12], // D
  [-24, -12, -8, -5], // A
];
const FROST_MAJOR = [
  [-31, -19, -15, -12], // D
  [-24, -12, -8, -5], // A
  [-22, -10, -7, -3], // Bm
  [-26, -14, -10, -7], // G
];

/** The music box turns, the wind gusts; bells from chapter 2, low strings in the last. */
function musicBoxWaltz({ at, beat, chord, intensity, spb }: BeatInfo) {
  const tones = chord.slice(1).map((n) => n + 24);
  if (beat === 0) {
    inst.pad(chord.slice(1), at, spb * 3, 0.01, true);
    wind(at, spb * 3);
    if (intensity >= 2) inst.bass(chord[0], at, spb * 0.9, 0.14);
    if (intensity >= 3) chord.slice(1).forEach((n) => tone({ freq: NOTE(n), type: "sawtooth", start: at, length: spb * 3, volume: 0.008, bus: musicBus }));
  }
  musicBox(tones[(beat * 2) % tones.length], at);
  musicBox(tones[(beat * 2 + 1) % tones.length], at + spb / 2, 0.03);
  if (intensity >= 2 && beat !== 0) bells(at);
}

const FROST: Record<Track, TrackDef> = {
  lobby: { bpm: 100, level: 0.16, beatsPerBar: 3, bars: FROST_MAJOR, play: (b) => musicBoxWaltz({ ...b, intensity: 2 }) },
  // The storm outside: wind, and a music box winding down.
  briefing: {
    bpm: 66,
    level: 0.2,
    beatsPerBar: 3,
    bars: FROST_MINOR,
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        wind(at, spb * 3, 0.05);
        inst.pad(chord.slice(1), at, spb * 3, 0.01, true);
      }
      musicBox(chord.slice(1)[beat % (chord.length - 1)] + 24, at, 0.035);
    },
  },
  investigation: { bpm: 96, level: 0.18, beatsPerBar: 3, bars: FROST_MINOR, play: musicBoxWaltz },
  solved: { bpm: 108, level: 0.17, beatsPerBar: 3, bars: FROST_MAJOR, play: (b) => musicBoxWaltz({ ...b, intensity: 2 }) },
  unsolved: {
    bpm: 58,
    level: 0.2,
    beatsPerBar: 3,
    bars: FROST_MINOR,
    play({ at, beat, chord, spb }) {
      if (beat === 0) {
        wind(at, spb * 3, 0.06);
        inst.pad(chord.slice(1), at, spb * 3, 0.01, true);
      }
      if (Math.random() < 0.35) musicBox(pick(chord.slice(1)) + 12, at, 0.03);
    },
  },
};

const TRACKS: Record<ThemeId, Record<Track, TrackDef>> = { noir: NOIR, radio: RADIO, bistro: BISTRO, frost: FROST };

/**
 * Under a vote: a heartbeat and trembling strings, 1 for a checkpoint answer
 * and 2 for the final report. The bistro's is a kitchen timer ticking instead.
 */
function tensionLayer({ at, beat, chord, spb, per }: BeatInfo, level: number, set: ThemeId) {
  if (set === "bistro") {
    tone({ freq: 2200, start: at, length: 0.02, volume: 0.05 * level, bus: musicBus });
    if (level >= 2) tone({ freq: 2200, start: at + spb / 2, length: 0.02, volume: 0.04, bus: musicBus });
    if (beat === 0) inst.kick(at, 0.18 * level);
    return;
  }
  if (beat === 0 || (level >= 2 && beat === Math.floor(per / 2))) {
    inst.kick(at, 0.22 * level);
    inst.kick(at + 0.22, 0.16 * level);
  }
  const top = chord[chord.length - 1] + 12;
  for (let k = 0; k < 4; k++) {
    tone({ freq: NOTE(top), type: "sawtooth", start: at + (k * spb) / 4, length: (spb / 4) * 0.85, volume: 0.009 * level, bus: musicBus });
  }
}

const music = (() => {
  /** "set:track", so the same track in another case's set counts as a different piece. */
  let desired: string | null = null;
  let current: string | null = null;
  let intensity = 1;
  let tension = 0;
  let ducked = false;
  let speaking = false;
  let timer = 0;
  let switching = 0;
  let nextBeat = 0;
  let beat = 0;

  const parse = (key: string) => key.split(":") as [ThemeId, Track];
  const defOf = (key: string) => {
    const [set, track] = parse(key);
    return TRACKS[set][track];
  };
  const level = () => (current ? defOf(current).level * (ducked || speaking ? 0.35 : 1) : 0);

  function fade(to: number, seconds: number) {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(musicBus.gain.value, t);
    musicBus.gain.linearRampToValueAtTime(to, t + seconds);
  }

  function tick() {
    if (!ctx || !current) return;
    const [set, name] = parse(current);
    const track = TRACKS[set][name];
    const per = track.beatsPerBar ?? 4;
    // The investigation quickens a little each chapter.
    const spb = (60 / track.bpm) * (name === "investigation" ? 1 - (intensity - 1) * 0.04 : 1);
    while (nextBeat < ctx.currentTime + 0.25) {
      const bar = Math.floor(beat / per) % track.bars.length;
      const info = { at: nextBeat - ctx.currentTime, beat: beat % per, bar, chord: track.bars[bar], intensity, spb, per };
      track.play(info);
      if (tension && name === "investigation") tensionLayer(info, tension, set);
      nextBeat += spb;
      beat++;
    }
  }

  function begin(key: string) {
    current = key;
    beat = 0;
    nextBeat = ctx!.currentTime + 0.05;
    if (!timer) timer = window.setInterval(tick, 50);
    fade(level(), 1.2);
  }

  function halt() {
    current = null;
    window.clearInterval(timer);
    timer = 0;
  }

  /** Brings what's playing in line with what the screen wants and the settings allow. */
  function apply() {
    load();
    if (!ctx) return;
    window.clearTimeout(switching);
    const target = settings.music ? desired : null;
    if (target === current) {
      if (current) fade(level(), 0.8);
      return;
    }
    if (!current) {
      if (target) begin(target);
      return;
    }
    fade(0, 0.9);
    switching = window.setTimeout(() => {
      halt();
      if (target) begin(target);
    }, 950);
  }

  return {
    set(track: Track | null, level_: number, set: ThemeId) {
      desired = track ? `${set}:${track}` : null;
      intensity = Math.max(1, Math.min(3, level_));
      apply();
    },
    tension(level_: number) {
      tension = level_;
    },
    duck(on: boolean) {
      ducked = on;
      if (current) fade(level(), 0.6);
    },
    speaking(on: boolean) {
      if (speaking === on) return;
      speaking = on;
      if (current) fade(level(), on ? 0.25 : 0.8);
    },
    apply,
  };
})();

/**
 * The world's room tone (W7.1): rain on the building, muffled indoors, and the hum of the room the camera is in.
 * Two noise and hum layers that ease towards whatever the world asks for; silent when sound is off.
 */
const ambience = (() => {
  let rain: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  let hum: GainNode | null = null;
  let want = { rain: 0, muffle: 0, hum: 0 };
  const build = () => {
    if (!ctx || rain) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 6000;
    const shape = ctx.createBiquadFilter();
    shape.type = "highpass";
    shape.frequency.value = 400;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(shape).connect(filter).connect(gain).connect(sfxBus);
    src.start();
    rain = { gain, filter };
    hum = ctx.createGain();
    hum.gain.value = 0;
    for (const [freq, level] of [
      [60, 1],
      [120, 0.5],
      [180, 0.2],
    ]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(hum);
      osc.start();
    }
    hum.connect(sfxBus);
  };
  const apply = () => {
    load();
    if (!ctx || ctx.state !== "running") return;
    build();
    if (!rain || !hum) return;
    const on = settings.sound ? 1 : 0;
    const t = ctx.currentTime;
    rain.gain.gain.setTargetAtTime(want.rain * 0.085 * on, t, 0.6);
    rain.filter.frequency.setTargetAtTime(6000 - want.muffle * 5200, t, 0.4);
    hum.gain.setTargetAtTime(want.hum * 0.02 * on, t, 0.8);
  };
  return {
    set(next: { rain: number; muffle: number; hum: number } | null) {
      want = next ?? { rain: 0, muffle: 0, hum: 0 };
      apply();
    },
    apply,
  };
})();

export const Ambience = {
  /** The room tone the world wants now (each 0 to 1), or null for silence. */
  set: (next: { rain: number; muffle: number; hum: number } | null) => ambience.set(next),
};

export const Music = {
  /** The track this screen wants (null for silence) from a case's music set; `intensity` 1 to 3 grows the investigation. */
  want: (track: Track | null, intensity = 1, set: ThemeId = "noir") => music.set(track, intensity, set),
  /** Tension under the music while a vote is open: 0 off, 1 checkpoint, 2 final report. */
  tension: (level: number) => music.tension(level),
  /** Quieter while people talk in voice chat. */
  duck: (on: boolean) => music.duck(on),
};
