/**
 * Case 001's character sheets (W2.3): where each character's moods and walk sit, and which picture to show when.
 * art/world/cast_sprites.py draws them and writes art/world/cast.json; a test keeps FRAMES the same as that list.
 * No React, no Phaser and no `@/` imports, so `node --test` can load it.
 */

/** The five moods every suspect is drawn in (src/lib/cast-art.ts). The detectives only have "idle". */
export type Mood = "idle" | "nervous" | "smug" | "shocked" | "cracked";
export const MOODS: Mood[] = ["idle", "nervous", "smug", "shocked", "cracked"];

/** A walk's three pictures: a wide stance with both feet down, the left foot up, the right foot up. */
export type Step = "walk-a" | "walk-b" | "walk-c";
/** Optional action pose names that future character sheets can supply (falls back cleanly to idle when absent). */
export type ActionPose = "blink" | "talk" | "wave" | "inspect" | "sus" | "point" | "gasp" | "idea" | "coffee" | "cheer";
export type Pose = Mood | Step | ActionPose;

/** The walk plays a, b, a, c, each for STEP_MS (or RUN_STEP_MS while running). */
export const WALK_CYCLE: Step[] = ["walk-a", "walk-b", "walk-a", "walk-c"];
export const STEP_MS = 130;
export const RUN_STEP_MS = 78;
/** Walking pace in cm per second: an unhurried stroll (135), or a brisk jog when holding Shift / double-tapping (265). */
export const WALK_CM_PER_S = 135;
export const RUN_CM_PER_S = 265;

/** One tile, in px, and the space round it on a sheet. */
export const TILE = { w: 300, h: 420 };
export const SHEET_GAP = 24;
export const PER_SHEET = 24;

export const CASE_SUSPECTS: Record<string, string[]> = {
  "case-001": ["priya", "squires", "ozzy", "rena"],
  "case-002": ["vince", "tess", "gus", "darla"],
  "case-003": ["amelie", "bertrand", "olu", "ruth"],
  "case-004": ["otto", "lily", "reginald", "greta"],
  harbor: ["marco", "arthur", "nora", "clara"],
};
const DETECTIVES = ["sam", "mei", "ali", "jo"];
const STEPS: Step[] = ["walk-a", "walk-b", "walk-c"];

/** Every frame in sheet order for a case: the suspects' moods then walks, then the detectives' standing pose and walks. */
export function framesFor(caseId = "case-001"): [string, Pose][] {
  const suspects = CASE_SUSPECTS[caseId] ?? CASE_SUSPECTS["case-001"];
  return [
    ...suspects.flatMap((id) => [...MOODS, ...STEPS].map((pose): [string, Pose] => [id, pose])),
    ...DETECTIVES.flatMap((id) => (["idle", ...STEPS] as Pose[]).map((pose): [string, Pose] => [id, pose])),
  ];
}

/** Case 001's frame list, kept exported for tests and helpers. */
export const FRAMES: [string, Pose][] = framesFor("case-001");

/** How many sheets a case's frames fill (2 for current casts; expands automatically if future sheets add pose frames). */
export const sheetsFor = (caseId = "case-001") => Math.ceil(framesFor(caseId).length / PER_SHEET);

/** How many sheets the frames fill (always 2: 48 frames at 24 per sheet). */
export const SHEETS = Math.ceil(FRAMES.length / PER_SHEET);

/** True only when this character actually has an explicit drawn frame for `pose` (no fallback to idle). */
export function hasPose(id: string, pose: Pose, caseId = "case-001"): boolean {
  return framesFor(caseId).some(([who, p]) => who === id && p === pose);
}

/** Which sheet and which frame on it show this character in this pose. A mood they're not drawn in falls back to idle. */
export function frameOf(id: string, pose: Pose, caseId = "case-001"): { sheet: number; frame: number } | null {
  const frames = framesFor(caseId);
  let n = frames.findIndex(([who, p]) => who === id && p === pose);
  if (n < 0 && pose !== "idle") n = frames.findIndex(([who, p]) => who === id && p === "idle");
  return n < 0 ? null : { sheet: Math.floor(n / PER_SHEET), frame: n % PER_SHEET };
}

/** The pose for someone: their mood while standing, or the walk's picture for how long they've been moving. */
export function poseAt(mood: Mood, walkingMs: number | null, running = false): Pose {
  if (walkingMs === null) return mood;
  const stepMs = running ? RUN_STEP_MS : STEP_MS;
  return WALK_CYCLE[Math.floor(Math.max(0, walkingMs) / stepMs) % WALK_CYCLE.length];
}
