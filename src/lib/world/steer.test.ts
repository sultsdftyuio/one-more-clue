// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { worldOf } from "./plates.ts";
import { floorSpan, nearest, stairsFrom, type Reachable } from "./steer.ts";

const plate = worldOf("case-001")!;

test("walking with keys: each floor runs end to end through its open doors, off the walls", () => {
  assert.deepEqual(floorSpan(plate, { x: 900, z: 306 }), { x0: 38, x1: 2046 }, "the office, Lab 4, the corridor and the kitchen");
  assert.deepEqual(floorSpan(plate, { x: 1300, z: 6 }), { x0: 38, x1: 3066 }, "the maker space, the security office, the lobby and outside");
  assert.equal(floorSpan(plate, { x: 1300, z: 150 }), null, "halfway up the stairs is no floor");
});

test("the stairs: up from the lobby's foot, down from the corridor's top, and only near them", () => {
  const up = stairsFrom(plate, { x: 1088, z: 6 }, 1);
  assert.ok(up, "the foot of the stairs is by the lobby's left wall");
  assert.deepEqual(up![0], [1078, 6]);
  assert.deepEqual(up!.at(-1), [1078, 306]);
  assert.equal(stairsFrom(plate, { x: 1088, z: 6 }, -1), null, "nothing goes down from the ground floor");
  const down = stairsFrom(plate, { x: 1078, z: 306 }, -1);
  assert.deepEqual(down!.at(-1), [1078, 6]);
  assert.equal(stairsFrom(plate, { x: 1408, z: 6 }, 1), null, "too far from the stairs");
});

test("what's in reach: the nearest thing on your own floor, within arm's length", () => {
  const things: Reachable[] = [
    { kind: "spot", id: "laptop", x: 837, room: "lab4", label: "Priya's laptop" },
    { kind: "person", id: "priya", x: 908, room: "lab4", label: "Priya" },
    { kind: "spot", id: "printer", x: 202, room: "maker", label: "The 3D printers" },
  ];
  assert.equal(nearest(plate, { x: 898, z: 306 }, things)?.id, "priya");
  assert.equal(nearest(plate, { x: 848, z: 306 }, things)?.id, "laptop");
  assert.equal(nearest(plate, { x: 202, z: 306 }, things), null, "the printers are downstairs");
  assert.equal(nearest(plate, { x: 1308, z: 306 }, things), null);
  // Standing between a person and a machine, the machine wins unless the person is much closer.
  const lobby: Reachable[] = [
    { kind: "person", id: "squires", x: 1578, room: "lobby", label: "Squires" },
    { kind: "job", id: "penalty-ozzy", x: 1620, room: "lobby", label: "Ozzy's phone" },
  ];
  assert.equal(nearest(plate, { x: 1593, z: 6 }, lobby)?.id, "penalty-ozzy");
  assert.equal(nearest(plate, { x: 1568, z: 6 }, lobby)?.id, "squires");

  // Flavour props (`look`) show up when you pass them, and step aside whenever a real clue, side job or suspect is near.
  const office: Reachable[] = [
    { kind: "spot", id: "filing-cabinet", x: 204, room: "office", label: "Filing cabinet" },
    { kind: "look", id: "office-bookcase", x: 245, room: "office", label: "Bookcase" },
  ];
  assert.equal(nearest(plate, { x: 235, z: 306 }, office)?.id, "filing-cabinet", "real spots beat flavour props");
  assert.equal(nearest(plate, { x: 295, z: 306 }, office)?.id, "office-bookcase", "alone, the flavour prop is in reach");
});

test("Ali starts at the foot of the lobby stairs, clear of reception", () => {
  const ali = plate.people.find((p) => p.id === "ali")!;
  assert.ok(stairsFrom(plate, ali, 1), "Ali can go straight upstairs from their starting spot");
  assert.ok(ali.x < 1176, "Ali stands clear of the reception desk");
});

test("harbor 4-building street: continuous ground floor, isolated upstairs per building, all 4 staircases work both ways", () => {
  const harbor = worldOf("harbor")!;
  assert.ok(harbor, "harbor plate exists");
  // Continuous ground floor across all 4 buildings + alleys/pier (30 cm off each end wall)
  assert.deepEqual(floorSpan(harbor, { x: 240, z: 6 }), { x0: 94, x1: 3126 });
  assert.deepEqual(floorSpan(harbor, { x: 2245, z: 6 }), { x0: 94, x1: 3126 });

  // Each building's upstairs stays safely bounded inside its own walls (no walking across open air between buildings!)
  assert.deepEqual(floorSpan(harbor, { x: 315, z: 284 }), { x0: 94, x1: 500 }, "Radio studio upstairs");
  assert.deepEqual(floorSpan(harbor, { x: 1170, z: 284 }), { x0: 1006, x1: 1534 }, "Halden Lab 4 + Corridor upstairs");
  assert.deepEqual(floorSpan(harbor, { x: 2250, z: 284 }), { x0: 2040, x1: 2456 }, "Bakery Bistro Loft upstairs");
  assert.deepEqual(floorSpan(harbor, { x: 2950, z: 284 }), { x0: 2702, x1: 3126 }, "Antiques Attic upstairs");

  // All 4 interior staircases work both up and down
  const pairs: Array<{ name: string; foot: [number, number]; top: [number, number] }> = [
    { name: "Radio", foot: [470, 6], top: [392, 284] },
    { name: "Halden", foot: [1504, 6], top: [1394, 284] },
    { name: "Bakery", foot: [2424, 6], top: [2424, 284] },
    { name: "Antiques", foot: [3088, 6], top: [2992, 284] },
  ];
  for (const s of pairs) {
    const up = stairsFrom(harbor, { x: s.foot[0], z: s.foot[1] }, 1);
    assert.ok(up, `${s.name} stairs go up from ground`);
    assert.deepEqual(up!.at(-1), s.top, `${s.name} stairs land upstairs`);
    assert.equal(stairsFrom(harbor, { x: s.foot[0], z: s.foot[1] }, -1), null, `${s.name} ground has no downstairs`);

    const down = stairsFrom(harbor, { x: s.top[0], z: s.top[1] }, -1);
    assert.ok(down, `${s.name} stairs go down from upstairs`);
    assert.deepEqual(down!.at(-1), s.foot, `${s.name} stairs land downstairs`);
    assert.equal(stairsFrom(harbor, { x: s.top[0], z: s.top[1] }, 1), null, `${s.name} upstairs has no higher floor`);
  }
});
