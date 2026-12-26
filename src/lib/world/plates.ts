/**
 * The painted buildings the world can open, as the world scene draws them. The rooms, the plate's size and where
 * each suspect stands come from the case's own `world` section (src/data/cases/<case>.world.ts); this adds what
 * only the drawing needs: sprite tiles, the detectives, idle timing and the furniture people stand behind.
 * The pictures live in src/assets/world/<case>/ (scripts/world-assets.py).
 *
 * World units are centimetres: x runs left to right, z runs up from the ground floor.
 * No React, no Phaser and no `@/` imports, so `node --test` can load it.
 */
import { case001Building } from "../../data/cases/case-001.building.ts";
import { case002Building } from "../../data/cases/case-002.building.ts";
import { case003Building } from "../../data/cases/case-003.building.ts";
import { case004Building } from "../../data/cases/case-004.building.ts";
import { harborBuilding } from "../../data/cases/harbor.building.ts";
import type { CaseWorld, WorldLook } from "../game/types.ts";
import type { Mood } from "./sprites.ts";

export type WorldRoom = {
  id: string;
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** The colour of the room's light, as a tint for the people in it (0xRRGGBB; white leaves them as drawn). */
  light: number;
};

/** Someone standing in the building: their feet at (x, z), drawn with one tile of the case's sprite atlas. */
export type WorldPerson = {
  id: string;
  x: number;
  z: number;
  /** One of the four detectives (players wear these), rather than a suspect. */
  detective?: boolean;
  /** The case's suspect id, for suspects. */
  suspect?: string;
  /** How a suspect looks while standing, from the case's world; detectives are always "idle". */
  mood?: Mood;
  /** Stands behind the furniture in `occluders`, so it's drawn before them. */
  behind?: boolean;
  /** Start of this person's idle bob, in seconds, so the cast doesn't breathe in step. */
  delay: number;
};

/** A piece of furniture cut out of the plate (scripts/world-assets.py) and drawn over the people behind it. */
export type WorldOccluder = {
  id: string;
  /**
   * The outline in world cm (art/world/front.json). Its box is the cut-out's, and a tap inside it can't reach
   * anyone standing behind. For most pieces it's the whole box, so a tap between a bench's legs counts as the bench.
   */
  outline: [number, number][];
};

/**
 * The small things that move in a painted building (W2.5), in world cm. All of it is decoration: nothing here is a
 * clue, and it all holds still for players who ask their device for less motion.
 */
export type WorldAmbience = {
  /** Where rain falls: open air only, never inside. */
  rain: { x0: number; x1: number; z0: number; z1: number }[];
  /** Window glass that rain runs down. */
  windows: { x0: number; x1: number; z0: number; z1: number }[];
  /** Little lights that blink: a colour, and how many seconds between blinks. */
  leds: { x: number; z: number; colour: number; every: number }[];
  /** A strip light that stutters now and then, and the room it dims when it does. */
  flicker: { x: number; z: number; w: number; room: string } | null;
  /** Where steam rises from (a hot drink). */
  steam: { x: number; z: number }[];
  /** Wall clocks: a red second hand goes round on each. */
  clocks: { x: number; z: number; r: number }[];
  /** The sky band clouds drift through, slower than the building when the camera pans. */
  clouds: { z0: number; z1: number } | null;
};

export type WorldPlate = {
  caseId: string;
  /** What the building is, for screen readers: the canvas itself has no text. */
  label: string;
  /** The world the plate covers, in cm. */
  extent: { x0: number; x1: number; z0: number; z1: number };
  /** Plate pixels per cm. */
  pxPerCm: number;
  /** The painted plate's size in px. */
  size: { w: number; h: number };
  /** Where each of the plate's tiles sits, in px, left to right (the case's `plate.tiles`). */
  tiles: { x: number; w: number }[];
  rooms: WorldRoom[];
  people: WorldPerson[];
  occluders: WorldOccluder[];
  ambience: WorldAmbience;
  /** Non-clue props in the rooms with a short flavour remark when inspected up close. */
  looks: WorldLook[];
  /** The ways between rooms (doors, stairs), for the rewind's ghosts to walk (W4). */
  links: { from: string; to: string; path: [number, number][] }[];
};

/** The rooms in the building (away rooms aren't on the plate) and the plate's size, from the case's world, with each room's light. */
function fromWorld(world: Pick<CaseWorld, "rooms" | "plate" | "links" | "looks">, lights: Record<string, number>) {
  const rooms = world.rooms.flatMap((r) => (r.box ? [{ id: r.id, name: r.name, ...r.box, light: lights[r.id] ?? 0xffffff }] : []));
  const links = world.links.map(({ from, to, path }) => ({ from, to, path }));
  return { extent: world.plate.extent, pxPerCm: world.plate.pxPerCm, size: world.plate.size, tiles: world.plate.tiles, rooms, links, looks: world.looks ?? [] };
}

/** Where a suspect waits and how they look, from the case's world. */
const standing = (world: Pick<CaseWorld, "people">, suspect: string) => {
  const { x, z, mood } = world.people[suspect];
  return { suspect, x, z, mood };
};

const case001: WorldPlate = {
  caseId: "case-001",
  label:
    "The Halden Innovation Building at night, cut open: upstairs the professor's office, Lab 4, the corridor and the staff kitchen; downstairs the dark maker space, the security office and the lobby with its stairs; then the covered entrance, the car park and the North Gate outside in the rain.",
  // Each room's light on the people in it, picked from the painter's lamps (LIGHTS in art/world/world.py) and kept
  // gentle: Lab 4's cool strip lights, the dark blue of the maker space at night, the corridor's and lobby's warm
  // bulbs, the office's desk lamp, the kitchen's bright tubes, the security office's screens, and moonlight outside.
  ...fromWorld(case001Building, {
    office: 0xe6d6c2,
    lab4: 0xeef2ff,
    corridor: 0xfff1df,
    kitchen: 0xf6f8f2,
    maker: 0x8f9ad0,
    security: 0xaebbe6,
    lobby: 0xffedd6,
    outside: 0xb3c0ea,
  }),
  // Back to front, as the "001 · Close-up" board draws them. Ozzy stands behind the security desk:
  // the board lowers him so his head still clears it at 80% size (115 - 75 × 0.8).
  people: [
    { id: "mei", x: 773, z: 306, detective: true, delay: 0.2 },
    { id: "priya", ...standing(case001Building, "triangle"), delay: 0.9 },
    { id: "jo", x: 996, z: 306, detective: true, delay: 1.4 },
    { id: "sam", x: 1238, z: 306, detective: true, delay: 0.5 },
    { id: "rena", ...standing(case001Building, "rectangle"), delay: 1.1 },
    { id: "ozzy", ...standing(case001Building, "circle"), behind: true, delay: 1.7 },
    { id: "ali", x: 1118, z: 6, detective: true, delay: 0.3 },
    { id: "squires", ...standing(case001Building, "square"), delay: 1.0 },
  ],
  // The furniture people can stand behind: art/world/front.json, which a test keeps this the same as. Each one is
  // drawn over whoever stands behind it, from src/assets/world/case-001/front/<id>.webp (scripts/world-assets.py).
  // The desk's outline is its real shape; the others are their boxes, and their pictures carry the exact shape.
  occluders: [
    { id: "desk", outline: [[1176, 6], [1405.6, 6], [1405.6, 94.8], [1392, 113.2], [1338.4, 113.2], [1338.4, 133.2], [1319.2, 133.2], [1317.6, 113.2], [1317.6, 144.4], [1314.4, 150.8], [1303.2, 150.8], [1300, 144.4], [1300, 113.2], [1274.4, 113.2], [1274.4, 153.2], [1214.4, 153.2], [1214.4, 113.2], [1185.6, 113.2], [1176, 94.8]] },
    { id: "lab-bench", outline: [[615.5, 305.5], [1010.5, 305.5], [1010.5, 452.5], [615.5, 452.5]] },
    { id: "lab-chair", outline: [[983.5, 306.5], [1040.5, 306.5], [1040.5, 418.5], [983.5, 418.5]] },
    { id: "printer-bench", outline: [[123.5, 6], [280.5, 6], [280.5, 124.5], [123.5, 124.5]] },
    { id: "stool", outline: [[305.5, 6], [334.5, 6], [334.5, 68.5], [305.5, 68.5]] },
    { id: "laser-cutter", outline: [[365.5, 5.5], [462.5, 5.5], [462.5, 102.5], [365.5, 102.5]] },
    { id: "corridor-bench", outline: [[1307.5, 306], [1428.5, 306], [1428.5, 352.5], [1307.5, 352.5]] },
    { id: "water-cooler", outline: [[1511.5, 305.5], [1544.5, 305.5], [1544.5, 444.5], [1511.5, 444.5]] },
  ],
  // Measured on the plate (art/world/world.py): the rain outside and over the roof, Lab 4's, the maker space's and the
  // office's windows, the badge readers, the printers, the roof antenna, the gate camera, the security office's radio
  // and tour-wand charger and the coffee machine, the corridor's right-hand strip light, Ozzy's flask on the desk and
  // the kitchen kettle, and the two wall clocks.
  ambience: {
    rain: [
      { x0: 2098, x1: 3100, z0: -70, z1: 780 },
      { x0: -60, x1: 2098, z0: 668, z1: 780 },
    ],
    windows: [
      { x0: 735, x1: 838, z0: 437, z1: 530 },
      { x0: 140, x1: 242, z0: 120, z1: 230 },
      { x0: 44, x1: 160, z0: 414, z1: 532 },
    ],
    leds: [
      { x: 1137, z: 436, colour: 0x3dd68c, every: 2.4 },
      { x: 1653, z: 130, colour: 0x3dd68c, every: 2.9 },
      { x: 167, z: 83, colour: 0x7fb2ff, every: 1.3 },
      { x: 215, z: 83, colour: 0x7fb2ff, every: 1.7 },
      { x: 263, z: 83, colour: 0x7fb2ff, every: 1.1 },
      { x: 1488, z: 772, colour: 0xff3a3a, every: 2.0 },
      { x: 2856, z: 324, colour: 0xff3a3a, every: 3.3 },
      { x: 747, z: 88, colour: 0x3dd68c, every: 1.9 },
      { x: 902, z: 92, colour: 0x3dd68c, every: 2.6 },
      { x: 1938, z: 434, colour: 0xff3a4a, every: 3.7 },
    ],
    flicker: { x: 1498, z: 575, w: 120, room: "corridor" },
    steam: [
      { x: 1309, z: 154 },
      { x: 1778, z: 432 },
    ],
    clocks: [
      { x: 920, z: 544, r: 17 },
      { x: 1376, z: 532, r: 11 },
    ],
    clouds: { z0: 690, z1: 775 },
  },
};

const case002: WorldPlate = {
  caseId: "case-002",
  label:
    "KNHT 99.1 FM radio station at 12:15 AM, cut open: upstairs Studio A, the control room and Studio B; downstairs the green room and corridor with its stairs; then the back yard and car park outside.",
  ...fromWorld(case002Building, {
    studioA: 0xf0e8e0,
    control: 0xd4e2f8,
    studioB: 0xffe4cc,
    green: 0xfff0dc,
    corridor: 0xfff2e0,
    back: 0xbac8e8,
    carpark: 0xc2cde8,
  }),
  people: [
    { id: "vince", ...standing(case002Building, "square"), delay: 0.4 },
    { id: "jo", x: 970, z: 306, detective: true, delay: 1.2 },
    { id: "tess", ...standing(case002Building, "triangle"), delay: 0.8 },
    { id: "darla", ...standing(case002Building, "rectangle"), delay: 1.5 },
    { id: "sam", x: 980, z: 6, detective: true, delay: 0.3 },
    { id: "mei", x: 1100, z: 6, detective: true, delay: 0.9 },
    { id: "gus", ...standing(case002Building, "circle"), delay: 1.1 },
    { id: "ali", x: 1520, z: 6, detective: true, delay: 0.6 },
  ],
  occluders: [
    { id: "studioA-desk", outline: [[334, 318], [572, 318], [572, 408], [334, 408]] },
    { id: "control-desk", outline: [[846, 318], [1090, 318], [1090, 405], [846, 405]] },
    { id: "green-sofa", outline: [[82, 18], [302, 18], [302, 128], [82, 128]] },
  ],
  ambience: {
    rain: [],
    windows: [],
    leds: [
      { x: 420, z: 768, colour: 0xff3e45, every: 1.6 },
      { x: 691, z: 438, colour: 0x3dd68c, every: 2.5 },
      { x: 1028, z: 457, colour: 0xf5b841, every: 1.4 },
      { x: 1228, z: 457, colour: 0xff525a, every: 2.1 },
      { x: 1761, z: 140, colour: 0xff525a, every: 2.7 },
      { x: 2546, z: 249, colour: 0xff3e45, every: 3.1 },
    ],
    flicker: null,
    steam: [{ x: 558, z: 140 }],
    clocks: [{ x: 470, z: 526, r: 18 }],
    clouds: { z0: 690, z1: 775 },
  },
};

const case003: WorldPlate = {
  caseId: "case-003",
  label:
    "Maison Lune bistro at 9:45 PM, cut open: upstairs the pastry kitchen, the pass and the storeroom with its stairs; downstairs the dining room at Table 1 and Table 9 with the cellar bar.",
  ...fromWorld(case003Building, {
    pastry: 0xfff5e8,
    pass: 0xfff2e0,
    store: 0xdccbb8,
    table1: 0xffe4c4,
    table9: 0xffdab4,
  }),
  people: [
    { id: "ruth", ...standing(case003Building, "rectangle"), behind: true, delay: 0.5 },
    { id: "amelie", ...standing(case003Building, "triangle"), behind: true, delay: 0.9 },
    { id: "jo", x: 1380, z: 306, detective: true, delay: 1.3 },
    { id: "olu", ...standing(case003Building, "circle"), delay: 0.7 },
    { id: "sam", x: 960, z: 6, detective: true, delay: 0.2 },
    { id: "mei", x: 1380, z: 6, detective: true, delay: 1.1 },
    { id: "bertrand", ...standing(case003Building, "square"), delay: 1.5 },
    { id: "ali", x: 1940, z: 6, detective: true, delay: 0.4 },
  ],
  occluders: [
    { id: "pastry-island", outline: [[252, 318], [638, 318], [638, 412], [252, 412]] },
    { id: "pass-counter", outline: [[1054, 318], [1502, 318], [1502, 414], [1054, 414]] },
    { id: "table9-bar", outline: [[1984, 18], [2426, 18], [2426, 126], [1984, 126]] },
  ],
  ambience: {
    rain: [],
    windows: [],
    leds: [{ x: 1506, z: 514, colour: 0xff4a52, every: 2.0 }],
    flicker: null,
    steam: [],
    clocks: [{ x: 1018, z: 526, r: 16 }],
    clouds: { z0: 690, z1: 775 },
  },
};

const case004: WorldPlate = {
  caseId: "case-004",
  label:
    "Pinecrest Lodge at 12:20 AM, cut open: upstairs the lounge with its stone fireplace and the boot room; downstairs the boiler room and breaker room; then the calm snowy back garden with its snowman outside.",
  ...fromWorld(case004Building, {
    lounge: 0xffe4c4,
    boot: 0xefe0cc,
    boiler: 0xd0c8be,
    breaker: 0xc2d0e6,
    garden: 0xc6d6f0,
  }),
  people: [
    { id: "otto", ...standing(case004Building, "circle"), delay: 0.6 },
    { id: "sam", x: 560, z: 306, detective: true, delay: 0.3 },
    { id: "lily", ...standing(case004Building, "triangle"), delay: 1.0 },
    { id: "mei", x: 1120, z: 306, detective: true, delay: 1.4 },
    { id: "reginald", ...standing(case004Building, "square"), behind: true, delay: 0.8 },
    { id: "jo", x: 1180, z: 6, detective: true, delay: 0.5 },
    { id: "ali", x: 1600, z: 6, detective: true, delay: 1.2 },
    { id: "greta", ...standing(case004Building, "rectangle"), delay: 1.6 },
  ],
  occluders: [
    { id: "lounge-table", outline: [[396, 318], [504, 318], [504, 382], [396, 382]] },
    { id: "boot-bench", outline: [[1604, 318], [1789, 318], [1789, 372], [1604, 372]] },
    { id: "boiler-desk", outline: [[636, 18], [750, 18], [750, 108], [636, 108]] },
  ],
  ambience: {
    // Snow stopped falling at 11:30 PM: keep the garden completely still!
    rain: [],
    windows: [],
    leds: [{ x: 1409, z: 446, colour: 0x3dd68c, every: 2.4 }],
    flicker: null,
    steam: [],
    clocks: [],
    clouds: { z0: 690, z1: 775 },
  },
};

const harbor: WorldPlate = {
  caseId: "harbor",
  label:
    "Cozy Harbor Old Town Street in pouring rain: four unique buildings along one wet cobblestone waterfront — Harbor FM 99.1 Radio, Halden Innovation Building, Harbor Bakery & Bistro, and Black Cat Antiques.",
  ...fromWorld(harborBuilding, {
    records: 0xf0d6dc,
    studio: 0xecd4f2,
    alley: 0xc8daf5,
    halden_security: 0xc2d4f0,
    halden_lobby: 0xffe8cc,
    halden_lab4: 0xdcf0ff,
    halden_corridor: 0xffe4c2,
    pier: 0xd0dff7,
    bakery: 0xffe8c8,
    bistro: 0xf7dfc2,
    lane: 0xcbd9f5,
    antiques: 0xcff5e3,
    attic: 0xe6d6be,
  }),
  people: [
    { id: "sam", x: 750, z: 6, detective: true, behind: true, delay: 0.2 },
    { id: "mei", x: 1365, z: 6, detective: true, behind: true, delay: 0.7 },
    { id: "ali", x: 1850, z: 6, detective: true, behind: true, delay: 1.1 },
    { id: "jo", x: 310, z: 6, detective: true, behind: true, delay: 1.5 },
    { id: "marco", ...standing(harborBuilding, "circle"), behind: true, delay: 0.5 },
    { id: "arthur", ...standing(harborBuilding, "square"), behind: true, delay: 0.9 },
    { id: "nora", ...standing(harborBuilding, "triangle"), behind: true, delay: 1.3 },
    { id: "clara", ...standing(harborBuilding, "rectangle"), behind: true, delay: 1.7 },
  ],
  occluders: [
    { id: "alley-lamp", outline: [[670, -24], [760, -24], [760, 280], [670, 280]] },
    { id: "pier-lamp", outline: [[1815, -24], [1905, -24], [1905, 280], [1815, 280]] },
    { id: "studio-console", outline: [[218, 282], [470, 282], [470, 352], [218, 352]] },
    { id: "halden-desk", outline: [[1288, 2], [1454, 2], [1454, 74], [1288, 74]] },
    { id: "bakery-counter", outline: [[2174, 2], [2392, 2], [2392, 80], [2174, 80]] },
    { id: "antiques-counter", outline: [[2816, 2], [3018, 2], [3018, 80], [2816, 80]] },
  ],
  ambience: {
    rain: [
      { x0: 540, x1: 965, z0: 0, z1: 760 },
      { x0: 1580, x1: 2000, z0: 0, z1: 760 },
      { x0: 2495, x1: 2665, z0: 0, z1: 760 },
    ],
    windows: [
      { x0: 1020, x1: 1210, z0: 360, z1: 460 },
      { x0: 2210, x1: 2305, z0: 350, z1: 455 },
      { x0: 2805, x1: 2875, z0: 370, z1: 460 },
    ],
    leds: [
      { x: 178, z: 734, colour: 0xff385c, every: 2.0 },
      { x: 256, z: 392, colour: 0x50f598, every: 1.1 },
      { x: 286, z: 392, colour: 0xffd452, every: 1.5 },
      { x: 452, z: 428, colour: 0xff4c88, every: 3.2 },
      { x: 842, z: 262, colour: 0x4ff2a8, every: 2.6 },
    ],
    flicker: { x: 452, z: 428, w: 80, room: "studio" },
    steam: [
      { x: 2415, z: 695 },
      { x: 2095, z: 125 },
    ],
    clocks: [{ x: 2742, z: 162, r: 12 }],
    clouds: { z0: 640, z1: 760 },
  },
};

const WORLDS: Record<string, WorldPlate> = {
  [case001.caseId]: case001,
  [case002.caseId]: case002,
  [case003.caseId]: case003,
  [case004.caseId]: case004,
  [harbor.caseId]: harbor,
};

/** The case's painted building, or null while it has none. */
export const worldOf = (caseId: string): WorldPlate | null => WORLDS[caseId] ?? null;

/** Only cases with a painted building can open a world room. */
export const hasWorld = (caseId: string) => Boolean(worldOf(caseId));
