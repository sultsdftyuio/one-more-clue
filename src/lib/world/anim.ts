/**
 * Pure character animation & emote choreography math for the world scene.
 * Computes expressive body movement (hops, leans, lunges, squash/stretch, blinks,
 * idle habits, mood jitters, talking motion, and stair-climbing bounce) with zero
 * Phaser or React imports so `node --test` can cover every state deterministically.
 */
import type { Mood, Pose } from "./sprites.ts";

export type EmoteAnim = "wave" | "inspect" | "sus" | "point" | "gasp" | "idea" | "coffee" | "cheer";

export type MotionDelta = {
  /** Horizontal offset as a share of character height (positive = right). */
  dx: number;
  /** Vertical lift off the floor as a share of character height (positive = up). */
  lift: number;
  /** Body rotation in radians (positive = clockwise). */
  lean: number;
  /** Volume-preserving squash & stretch multipliers (1 = neutral). */
  scaleX: number;
  scaleY: number;
  /** Temporarily flip facing (e.g. glancing behind during "sus"). */
  flip: boolean;
  /** Optional drawn pose override while this animation is active. */
  pose: Pose | null;
};

export const NEUTRAL_MOTION: MotionDelta = {
  dx: 0,
  lift: 0,
  lean: 0,
  scaleX: 1,
  scaleY: 1,
  flip: false,
  pose: null,
};

/** Duration (ms) of each emote's full body choreography. */
export const EMOTE_DURATION_MS: Record<EmoteAnim, number> = {
  wave: 1180,
  inspect: 1380,
  sus: 1480,
  point: 1140,
  gasp: 1080,
  idea: 1180,
  coffee: 1340,
  cheer: 1460,
};

/** Map an emote's icon / label (including remote multiplayer emotes) to its body choreography. */
export function animForEmote(icon: string, label?: string): EmoteAnim {
  const text = `${icon} ${label ?? ""}`.toLowerCase();
  if (icon === "👋" || text.includes("hey") || text.includes("wave") || icon === "😊") return "wave";
  if (icon === "🔍" || text.includes("clue")) return "inspect";
  if (icon === "🤨" || text.includes("sus") || icon === "👀") return "sus";
  if (icon === "👉" || text.includes("come") || text.includes("here")) return "point";
  if (icon === "😱" || icon === "❗" || icon === "😅" || icon === "😳" || text.includes("wait") || text.includes("what")) return "gasp";
  if (icon === "💡" || text.includes("idea")) return "idea";
  if (icon === "☕" || text.includes("help") || text.includes("coffee")) return "coffee";
  if (icon === "🎉" || icon === "👏" || icon === "✨" || icon === "📌" || text.includes("nailed") || text.includes("pinned")) return "cheer";
  return "wave";
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/**
 * Evaluate an active emote's body choreography at `elapsedMs` since the emote started.
 * Returns `null` once the choreography finishes.
 */
export function emoteMotion(anim: EmoteAnim, elapsedMs: number, facing: 1 | -1): MotionDelta | null {
  const dur = EMOTE_DURATION_MS[anim];
  if (elapsedMs < 0 || elapsedMs >= dur) return null;
  const p = elapsedMs / dur; // 0..1 progress
  const fadeOut = p > 0.84 ? 1 - smooth((p - 0.84) / 0.16) : 1;

  switch (anim) {
    case "wave": {
      // Friendly hello hop + 3 lively side-to-side rocking waves
      const hop = p < 0.28 ? Math.sin((p / 0.28) * Math.PI) : 0;
      const sway = Math.sin(p * Math.PI * 5.0) * 0.11 * fadeOut;
      const stretch = hop * 0.11 - (p > 0.26 && p < 0.36 ? Math.sin(((p - 0.26) / 0.1) * Math.PI) * 0.08 : 0);
      return {
        dx: sway * 0.12,
        lift: hop * 0.085,
        lean: sway,
        scaleX: 1 - stretch * 0.65,
        scaleY: 1 + stretch,
        flip: false,
        pose: "wave",
      };
    }

    case "inspect": {
      // Detective crouch -> lean forward sweeping magnifying glass -> crisp spring back up
      const crouch = p < 0.18 ? smooth(p / 0.18) : p < 0.82 ? 1 : 1 - smooth((p - 0.82) / 0.18);
      const sweep = p > 0.18 && p < 0.82 ? Math.sin(((p - 0.18) / 0.64) * Math.PI * 2.5) : 0;
      return {
        dx: facing * crouch * 0.075 + sweep * 0.028,
        lift: 0,
        lean: facing * (crouch * 0.13 + sweep * 0.045),
        scaleX: 1 + crouch * 0.07,
        scaleY: 1 - crouch * 0.085,
        flip: false,
        pose: "inspect",
      };
    }

    case "sus": {
      // Skeptical lean-back + suspicious glance behind + creeping side-eye lean-in
      const arch = p < 0.22 ? smooth(p / 0.22) : fadeOut;
      const glance = p >= 0.34 && p <= 0.62;
      const leanDir = glance ? -facing : facing;
      const bob = Math.sin(p * Math.PI * 4) * 0.014 * arch;
      return {
        dx: -leanDir * 0.045 * arch,
        lift: 0,
        lean: -leanDir * (0.11 * arch + bob),
        scaleX: 1 + 0.04 * arch,
        scaleY: 1 - 0.045 * arch,
        flip: glance,
        pose: "sus",
      };
    }

    case "point": {
      // Quick coil back -> snappy forward lunge + 2 insistent beckon bounces
      const wind = p < 0.16 ? Math.sin((p / 0.16) * Math.PI) : 0;
      const lunge = p >= 0.14 ? (p < 0.3 ? smooth((p - 0.14) / 0.16) : fadeOut) : 0;
      const beckon = p > 0.28 && p < 0.82 ? Math.abs(Math.sin(((p - 0.28) / 0.54) * Math.PI * 2)) : 0;
      const stretch = lunge * 0.06 - wind * 0.09 + beckon * 0.04;
      return {
        dx: facing * (lunge * 0.12 - wind * 0.045 + beckon * 0.025),
        lift: beckon * 0.032,
        lean: facing * (lunge * 0.14 - wind * 0.09 + beckon * 0.03),
        scaleX: 1 - stretch * 0.6,
        scaleY: 1 + stretch,
        flip: false,
        pose: "point",
      };
    }

    case "gasp": {
      // Instant dramatic recoil jump + startled tremble on landing
      const jump = p < 0.42 ? Math.sin((p / 0.42) * Math.PI) : 0;
      const land = p >= 0.4 && p < 0.56 ? Math.sin(((p - 0.4) / 0.16) * Math.PI) : 0;
      const shiver = p >= 0.42 ? Math.sin(p * Math.PI * 16) * 0.024 * (1 - (p - 0.42) / 0.58) : 0;
      const stretch = jump * 0.15 - land * 0.14;
      return {
        dx: -facing * (jump * 0.06 + (1 - p) * 0.03) + shiver,
        lift: jump * 0.155,
        lean: -facing * jump * 0.13 + shiver * 2.2,
        scaleX: 1 - stretch * 0.65,
        scaleY: 1 + stretch,
        flip: false,
        pose: "gasp",
      };
    }

    case "idea": {
      // Brief thoughtful dip -> snappy eureka pop-hop -> joyful shimmer at top
      const dip = p < 0.2 ? Math.sin((p / 0.2) * Math.PI) : 0;
      const pop = p >= 0.18 && p < 0.62 ? Math.sin(((p - 0.18) / 0.44) * Math.PI) : 0;
      const wiggle = p >= 0.42 ? Math.sin((p - 0.42) * Math.PI * 7) * 0.055 * fadeOut : 0;
      const stretch = pop * 0.14 - dip * 0.11;
      return {
        dx: wiggle * 0.15,
        lift: pop * 0.12,
        lean: wiggle - facing * pop * 0.05,
        scaleX: 1 - stretch * 0.65,
        scaleY: 1 + stretch,
        flip: false,
        pose: p < 0.16 ? "idle" : "idea",
      };
    }

    case "coffee": {
      // Dramatic tired/pleading sway + two cozy warm mug-sip bobs
      const sway = Math.sin(p * Math.PI * 3.0) * 0.085 * fadeOut;
      const sip = p > 0.15 && p < 0.85 ? Math.max(0, Math.sin(((p - 0.15) / 0.7) * Math.PI * 2)) : 0;
      return {
        dx: sway * 0.14,
        lift: 0,
        lean: sway + facing * sip * 0.055,
        scaleX: 1 + sip * 0.045,
        scaleY: 1 - sip * 0.055,
        flip: false,
        pose: "coffee",
      };
    }

    case "cheer": {
      // Joyful DOUBLE victory jump with alternating happy tilts!
      const hop1 = p < 0.44 ? Math.sin((p / 0.44) * Math.PI) : 0;
      const hop2 = p >= 0.48 && p < 0.92 ? Math.sin(((p - 0.48) / 0.44) * Math.PI) : 0;
      const midSquash = p >= 0.42 && p < 0.52 ? Math.sin(((p - 0.42) / 0.1) * Math.PI) : 0;
      const lift = Math.max(hop1 * 0.135, hop2 * 0.115);
      const lean = hop1 * 0.11 - hop2 * 0.11;
      const stretch = (hop1 + hop2) * 0.13 - midSquash * 0.12;
      return {
        dx: lean * 0.16,
        lift,
        lean,
        scaleX: 1 - stretch * 0.65,
        scaleY: 1 + stretch,
        flip: false,
        pose: "cheer",
      };
    }
  }
}

/**
 * Natural organic blinking rhythm per character: blinks every ~3.4–4.6 s for 135 ms,
 * with an occasional lively double-blink every third cycle.
 */
export function isBlinking(timeMs: number, phaseMs: number): boolean {
  const period = 3600 + (Math.abs(Math.round(phaseMs)) % 1100);
  const t = ((timeMs + phaseMs * 1.7) % period + period) % period;
  const cycle = Math.floor((timeMs + phaseMs * 1.7) / period);
  if (t < 130) return true;
  if (cycle % 3 === 0 && t >= 220 && t < 335) return true;
  return false;
}

/**
 * Continuous living idle & mood animation while a character is standing still:
 * - Nervous jitter, cracked slump, smug swagger, shocked tremble
 * - Cozy rain-shiver when standing outdoors in the storm
 * - Signature personality habits (Nora DJ groove, Marco proud breath, Arthur owl-tilt, detective look-around)
 */
export function idleMotion(
  id: string,
  timeMs: number,
  phaseMs: number,
  mood: Mood,
  inRain: boolean,
): MotionDelta {
  const t = timeMs + phaseMs;
  let dx = 0;
  let lift = 0;
  let lean = Math.sin((t / 2600) * Math.PI * 2) * 0.022;
  let stretch = Math.sin((t / 1700) * Math.PI * 2) * 0.015;

  // Mood-driven continuous body language
  if (mood === "nervous") {
    dx += Math.sin(t / 46) * 0.008;
    lean += Math.sin(t / 170) * 0.028;
    stretch = Math.sin((t / 780) * Math.PI * 2) * 0.026 - 0.02;
  } else if (mood === "shocked") {
    dx += Math.sin(t / 38) * 0.012;
    stretch = 0.03 + Math.sin(t / 95) * 0.018;
  } else if (mood === "cracked") {
    lean = -0.045 + Math.sin((t / 3400) * Math.PI * 2) * 0.015;
    stretch = -0.035 + Math.sin((t / 2900) * Math.PI * 2) * 0.018;
  } else if (mood === "smug") {
    lean = -0.03 + Math.sin((t / 2100) * Math.PI * 2) * 0.035;
    stretch = 0.018 + Math.sin((t / 1600) * Math.PI * 2) * 0.018;
  } else {
    // Personality micro-habits when calm/idle!
    if (id === "nora") {
      // Radio DJ rhythmic headphone groove!
      const beat = Math.abs(Math.sin((t / 460) * Math.PI));
      lean += Math.sin((t / 920) * Math.PI) * 0.04;
      stretch += (beat - 0.5) * 0.028;
      lift += beat * 0.012;
    } else if (id === "marco") {
      // Warm jovial baker proud puff & chuckle every ~5s
      const cycle = ((t % 5400) + 5400) % 5400;
      if (cycle < 900) {
        const k = Math.sin((cycle / 900) * Math.PI);
        stretch += k * 0.035;
        lean += Math.sin((cycle / 900) * Math.PI * 2) * 0.03;
      }
    } else if (id === "arthur") {
      // Curious barn-owl head/body tilt every ~6s
      const cycle = ((t % 6200) + 6200) % 6200;
      if (cycle < 1200) {
        lean += Math.sin((cycle / 1200) * Math.PI) * 0.065;
      }
    } else {
      // Natural weight-shift & alert perk-up every ~5.8s
      const cycle = ((t % 5800) + 5800) % 5800;
      if (cycle < 1100) {
        const k = Math.sin((cycle / 1100) * Math.PI);
        lean += k * 0.048 * (Math.floor(t / 5800) % 2 === 0 ? 1 : -1);
        stretch -= k * 0.022;
      }
    }
  }

  // Cute brief shiver if standing out in the cold harbor rain!
  if (inRain && mood === "idle") {
    const rainCycle = ((t % 5600) + 5600) % 5600;
    if (rainCycle > 2200 && rainCycle < 2680) {
      const env = Math.sin(((rainCycle - 2200) / 480) * Math.PI);
      dx += Math.sin(rainCycle / 26) * 0.014 * env;
      stretch -= 0.032 * env;
    }
  }

  return {
    dx,
    lift,
    lean,
    scaleX: 1 - stretch * 0.6,
    scaleY: 1 + stretch,
    flip: false,
    pose: null,
  };
}

/** Expressive speech bounce + mouth-open cadence while talking (`talking[id] > now`). */
export function talkMotion(timeMs: number, phaseMs: number): { lift: number; lean: number; mouthOpen: boolean } {
  const t = timeMs + phaseMs;
  const wave = Math.sin(t / 76);
  return {
    lift: Math.abs(wave) * 0.024,
    lean: Math.sin(t / 160) * 0.038,
    mouthOpen: wave > -0.1,
  };
}

/** Stair-climbing pitch & bounce so climbing up/down looks distinct from flat walking. */
export function stairMotion(dir: 1 | -1, elapsedMs: number, facing: 1 | -1): { lift: number; lean: number } {
  const arc = Math.abs(Math.sin((elapsedMs / 1000) * Math.PI * 3.6));
  return {
    lift: arc * (dir > 0 ? 0.055 : 0.032),
    lean: facing * (dir > 0 ? 0.11 : -0.065),
  };
}
