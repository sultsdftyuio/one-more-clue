// Run with: npm test
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { worldOf } from "./plates.ts";
import { CASE_SUSPECTS, FRAMES, frameOf, framesFor, MOODS, PER_SHEET, poseAt, RUN_CM_PER_S, RUN_STEP_MS, SHEET_GAP, SHEETS, STEP_MS, TILE, WALK_CM_PER_S, WALK_CYCLE } from "./sprites.ts";
import { personAt, roomAt, spriteOf, toPlate } from "./geometry.ts";
import { case002World } from "../../data/cases/case-002.world.ts";
import { case003World } from "../../data/cases/case-003.world.ts";
import { case004World } from "../../data/cases/case-004.world.ts";

const plate = worldOf("case-001")!;

test("the sheets hold exactly the frames the painter drew, in its order", () => {
  const drawn = JSON.parse(readFileSync("art/world/cast.json", "utf8")) as { tile: [number, number]; gap: number; perSheet: number; frames: [string, string][] };
  assert.deepEqual(FRAMES, drawn.frames);
  assert.deepEqual([TILE.w, TILE.h], drawn.tile);
  assert.equal(SHEET_GAP, drawn.gap);
  assert.equal(PER_SHEET, drawn.perSheet);
  for (let i = 0; i < SHEETS; i++) assert.ok(existsSync(`src/assets/world/case-001/cast-${i}.webp`), `sheet ${i}`);
  // Six across and four down a 2048 px sheet, with the gaps.
  assert.ok(SHEET_GAP + 6 * (TILE.w + SHEET_GAP) <= 2048 && SHEET_GAP + 4 * (TILE.h + SHEET_GAP) <= 2048);
});

test("every suspect is drawn in all five moods, and everyone in the building can stand and walk", () => {
  for (const person of plate.people) {
    for (const pose of ["idle", ...WALK_CYCLE] as const) assert.ok(frameOf(person.id, pose), `${person.id} ${pose}`);
    if (person.suspect) for (const mood of MOODS) assert.ok(frameOf(person.id, mood), `${person.id} ${mood}`);
  }
  // A detective has no moods of their own: they stay as they are.
  assert.deepEqual(frameOf("sam", "shocked"), frameOf("sam", "idle"));
  assert.equal(frameOf("nobody", "idle"), null);
});

test("standing shows the mood; walking plays wide stance, left foot up, wide stance, right foot up", () => {
  assert.equal(poseAt("nervous", null), "nervous");
  const steps = [0, 1, 2, 3, 4].map((n) => poseAt("idle", n * STEP_MS + 1));
  assert.deepEqual(steps, ["walk-a", "walk-b", "walk-a", "walk-c", "walk-a"]);
  assert.equal(poseAt("smug", 0), "walk-a", "a walk starts in the wide stance, whatever the mood");
  assert.ok(RUN_CM_PER_S > WALK_CM_PER_S * 1.8, "running is nearly twice walking speed");
  const runSteps = [0, 1, 2, 3].map((n) => poseAt("idle", n * RUN_STEP_MS + 1, true));
  assert.deepEqual(runSteps, ["walk-a", "walk-b", "walk-a", "walk-c"]);
});

test("Cases 002, 003 and 004 have matching sprite sheets, clear spots and looks, and no falling snow in Case 004", () => {
  const worlds = {
    "case-002": case002World,
    "case-003": case003World,
    "case-004": case004World,
  };
  for (const [caseId, world] of Object.entries(worlds)) {
    const p = worldOf(caseId)!;
    assert.ok(p, `${caseId} plate exists`);
    assert.equal(CASE_SUSPECTS[caseId].length, 4, `${caseId} suspects`);
    const drawn = JSON.parse(readFileSync(`art/world/cast-${caseId}.json`, "utf8")) as { frames: [string, string][] };
    assert.deepEqual(framesFor(caseId), drawn.frames, `${caseId} frames match painter`);
    for (let i = 0; i < SHEETS; i++) assert.ok(existsSync(`src/assets/world/${caseId}/cast-${i}.webp`), `${caseId} cast-${i}.webp`);
    for (let i = 0; i < p.tiles.length; i++) assert.ok(existsSync(`src/assets/world/${caseId}/plate-${i}.webp`), `${caseId} plate-${i}.webp`);
    assert.ok(existsSync(`src/assets/world/${caseId}/plate-map.webp`), `${caseId} plate-map.webp`);
    for (const o of p.occluders) {
      assert.ok(existsSync(`src/assets/world/${caseId}/front/${o.id}.webp`), `${caseId} front/${o.id}.webp`);
    }
    for (const person of p.people) {
      assert.ok(roomAt(p, person.x, person.z), `${caseId} ${person.id} stands in a room`);
      if (person.suspect) {
        const { feet, box } = spriteOf(p, person);
        assert.equal(personAt(p, feet.x, feet.y - box.h * 0.78), person.id, `${caseId} ${person.id} head stays tappable`);
      }
      for (const pose of ["idle", ...WALK_CYCLE] as const) assert.ok(frameOf(person.id, pose, caseId), `${caseId} ${person.id} ${pose}`);
      if (person.suspect) for (const mood of MOODS) assert.ok(frameOf(person.id, mood, caseId), `${caseId} ${person.id} ${mood}`);
    }
    for (const spot of world.spots) {
      const pt = toPlate(p, spot.x, spot.z);
      for (const [dx, dy] of [[0, 0], [-40, 0], [40, 0], [0, -40], [0, 40]]) {
        assert.equal(personAt(p, pt.x + dx, pt.y + dy), null, `${caseId} spot "${spot.id}" overlaps someone`);
      }
    }
    for (const room of p.rooms) {
      assert.ok(p.looks.filter((l) => l.room === room.id).length >= 2, `${caseId} ${room.id} has >= 2 looks`);
    }
    for (const look of p.looks) {
      const pt = toPlate(p, look.x, look.z);
      assert.equal(personAt(p, pt.x, pt.y), null, `${caseId} look "${look.id}" overlaps someone`);
    }
  }
  assert.equal(worldOf("case-004")!.ambience.rain.length, 0, "Case 004 snow stopped at 11:30 PM");
});
