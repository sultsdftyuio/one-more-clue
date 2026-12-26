// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeRewindSightings,
  formatNightMinute,
  generateHarborNight,
  HARBOR_REWIND_ROOMS,
  HARBOR_SUSPECT_LIST,
  HARBOR_SUSPECTS,
  nightAwards,
} from "./harborMystery.ts";
import { worldOf } from "./plates.ts";
import { ghostsAt, route } from "./rewind.ts";
import { roomAt } from "./geometry.ts";

const plate = worldOf("harbor")!;

function rewindBuilding() {
  return {
    rooms: HARBOR_REWIND_ROOMS.map((r) => {
      const box = plate.rooms.find((p) => p.id === r.id);
      return {
        id: r.id,
        name: r.name,
        kind: r.outdoor ? ("outside" as const) : ("inside" as const),
        box: box ? { x0: box.x0, x1: box.x1, z0: box.z0, z1: box.z1 } : undefined,
      };
    }),
    links: plate.links,
  };
}

test("50 generated Harbor nights are all solvable, valid, and cross-building with real Rewind walks", () => {
  const building = rewindBuilding();
  const seenBuildings = new Set<string>();
  const seenCulprits = new Set<string>();

  for (let n = 1; n <= 50; n++) {
    const night = generateHarborNight(n);
    seenBuildings.add(night.targetBuilding);
    seenCulprits.add(night.culprit);

    // Deterministic for same nightNumber + seed
    assert.deepEqual(generateHarborNight(n, night.seed), night);

    // Culprit NEVER owns the target building (so they always cross the street!)
    assert.notEqual(HARBOR_SUSPECTS[night.culprit].building, night.targetBuilding, `night ${n}: culprit crosses buildings`);

    // Exactly 5 clues, every clue sits cleanly inside its declared Harbor room
    assert.equal(night.clues.length, 5, `night ${n}: 5 clues`);
    const ids = new Set(night.clues.map((c) => c.id));
    assert.equal(ids.size, 5, `night ${n}: unique clue ids`);
    for (const clue of night.clues) {
      assert.equal(roomAt(plate, clue.x, clue.z), clue.room, `night ${n}: clue "${clue.id}" sits inside "${clue.room}"`);
    }

    // Both confrontation steps can be broken by the night's actual clues!
    assert.equal(night.confrontation.length, 2);
    for (const step of night.confrontation) {
      const matches = night.clues.filter((c) => step.acceptedKinds.includes(c.kind));
      assert.ok(matches.length >= 2, `night ${n}: step "${step.id}" has generous proof options (${matches.length})`);
    }

    // Rewind visual clash: interviewing culprit + finding scene clue shows TWO ghosts for the culprit at crime time!
    const sightings = activeRewindSightings(night, new Set([night.clues[0].id]), new Set([night.culprit]));
    const atCrime = ghostsAt(sightings, building, night.crimeMinute).ghosts.filter((g) => g.who === night.culprit);
    assert.equal(atCrime.length, 2, `night ${n}: culprit shows a visual 2-ghost clash at 11:20 PM`);
    assert.ok(atCrime.some((g) => g.says) && atCrime.some((g) => !g.says), `night ${n}: one lilac story ghost + one cyan proof ghost`);

    // Ground-truth "How They Did It" replay has a continuous routable walk across the street!
    const culpritHome = HARBOR_SUSPECTS[night.culprit].homeRoom;
    assert.ok(route(building, culpritHome, night.targetRoom), `night ${n}: routable path from ${culpritHome} to ${night.targetRoom}`);
    // Between minute 14 and 17 (leaving home -> street), culprit ghost actively walks across the street!
    const walkingOut = ghostsAt(night.truthReplaySightings, building, 15.5).ghosts.find((g) => g.who === night.culprit);
    assert.ok(walkingOut?.walking, `night ${n}: culprit ghost walks out into the rainy street at 11:15 PM`);
    // At minute 21, culprit ghost stands inside the crime room!
    const inCrime = ghostsAt(night.truthReplaySightings, building, 21).ghosts.find((g) => g.who === night.culprit);
    assert.equal(inCrime?.room, night.targetRoom, `night ${n}: culprit ghost stands in crime room at 11:21 PM`);
  }

  // Across 50 nights, all 4 buildings and all 4 suspects get picked!
  assert.equal(seenBuildings.size, 4, "all 4 buildings rotate as crime scenes");
  assert.equal(seenCulprits.size, HARBOR_SUSPECT_LIST.length, "all 4 suspects rotate as culprits");
});

test("formatNightMinute and nightAwards format times and awards cleanly", () => {
  assert.equal(formatNightMinute(0), "11:00 PM");
  assert.equal(formatNightMinute(20), "11:20 PM");
  assert.equal(formatNightMinute(40), "11:40 PM");
  const awards = nightAwards({ cluesFound: 5, mistakes: 0, emotesUsed: 4, seconds: 90 });
  assert.equal(awards.length, 3);
  assert.equal(awards[0].title, "Clean Sweep");
});
