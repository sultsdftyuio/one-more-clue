/**
 * Walking your own detective with keys or on-screen buttons: how far along their floor they can go, which stairs
 * they're standing at, and what's within reach to use. Pure, so `node --test` covers it.
 */
import type { Spot } from "./geometry.ts";
import type { WorldPlate } from "./plates.ts";

/** How close (cm along the floor) something has to be to use it, or stairs to take them. */
export const REACH_CM = 80;
export const STAIRS_CM = 60;
/** How far in from a floor's ends someone can walk, so they never stand in the wall. */
const MARGIN = 30;

/** The floor someone standing at `at` is on: the rooms whose floor line they stand on. */
function floorOf(plate: Pick<WorldPlate, "rooms">, at: Spot) {
  const here = plate.rooms.find((r) => at.x >= r.x0 - 30 && at.x <= r.x1 + 30 && Math.abs(at.z - 6 - r.z0) < 30);
  return here ? plate.rooms.filter((r) => r.z0 === here.z0) : [];
}

/** How far left and right someone can walk on their floor (contiguous rooms connected by open doors, never open air). */
export function floorSpan(plate: Pick<WorldPlate, "rooms">, at: Spot): { x0: number; x1: number } | null {
  const floor = floorOf(plate, at).sort((a, b) => a.x0 - b.x0);
  if (!floor.length) return null;
  const spans: { x0: number; x1: number }[] = [];
  for (const r of floor) {
    const last = spans[spans.length - 1];
    if (last && r.x0 - last.x1 <= 40) last.x1 = Math.max(last.x1, r.x1);
    else spans.push({ x0: r.x0, x1: r.x1 });
  }
  const hit = spans.find((s) => at.x >= s.x0 - 30 && at.x <= s.x1 + 30) ?? spans[0];
  return { x0: hit.x0 + MARGIN, x1: hit.x1 - MARGIN };
}

/**
 * Stairs (or any link that changes floor) whose end on this floor is near: up (`dir` 1) or down (-1). Returns the
 * walk from here, starting at the near end, or null.
 */
export function stairsFrom(plate: Pick<WorldPlate, "links">, at: Spot, dir: 1 | -1): [number, number][] | null {
  for (const link of plate.links) {
    const a = link.path[0];
    const b = link.path[link.path.length - 1];
    if (Math.abs(a[1] - b[1]) < 50) continue;
    for (const [near, far, path] of [
      [a, b, link.path],
      [b, a, [...link.path].reverse()],
    ] as const) {
      if (Math.abs(near[1] - at.z) > 30 || Math.abs(near[0] - at.x) > STAIRS_CM) continue;
      if (Math.sign(far[1] - near[1]) !== dir) continue;
      return path.map(([x, z]) => [x, z] as [number, number]);
    }
  }
  return null;
}

/** Something that can be used where it stands: a spot, a side job, a person, or a flavour prop (`look`). */
export type Reachable = { kind: "spot" | "job" | "person" | "look"; id: string; x: number; room: string | null; label: string };

/** Things count as this much nearer than people; flavour props count as further, so real clues and people always win. */
export const OBJECT_BIAS_CM = 30;
export const LOOK_REACH_CM = 68;
export const LOOK_PENALTY_CM = 35;

function reachPriority(t: Reachable, dist: number) {
  if (t.kind === "look") return dist + LOOK_PENALTY_CM;
  if (t.kind === "person") return dist;
  return dist - OBJECT_BIAS_CM;
}

/** Everything within reach on your floor, best first (objects and side jobs win over people, which win over flavour props). */
export function inReach(plate: Pick<WorldPlate, "rooms">, at: Spot, things: Reachable[]): Reachable[] {
  const floor = new Set(floorOf(plate, at).map((r) => r.id));
  return things
    .filter((t) => t.room && floor.has(t.room) && Math.abs(t.x - at.x) <= (t.kind === "look" ? LOOK_REACH_CM : REACH_CM))
    .map((t) => ({ t, d: reachPriority(t, Math.abs(t.x - at.x)) }))
    .sort((a, b) => a.d - b.d)
    .map(({ t }) => t);
}

/** The nearest thing within reach on your floor, or null. */
export function nearest(plate: Pick<WorldPlate, "rooms">, at: Spot, things: Reachable[]): Reachable | null {
  return inReach(plate, at, things)[0] ?? null;
}
