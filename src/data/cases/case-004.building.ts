import type { CaseWorld } from "@/lib/game/types";

/**
 * Case 004's building (Pinecrest Lodge at 12:20 AM) as anyone may see it in the browser.
 * Numbers match art/world/paint_cases.py at 2 px per cm.
 * NOTE: Snow stopped falling at 11:30 PM — no falling snow particles!
 */
export const case004Building: Pick<CaseWorld, "plate" | "floors" | "rooms" | "links" | "people" | "looks" | "ambience"> = {
  plate: {
    layers: ["plate-0.webp", "plate-1.webp"],
    tiles: [
      { x: 0, w: 3776 },
      { x: 3776, w: 1824 },
    ],
    extent: { x0: -60, x1: 2740, z0: -70, z1: 780 },
    pxPerCm: 2,
    size: { w: 5600, h: 1700 },
  },
  floors: [
    { id: "ground", name: "Service floor", z: 0 },
    { id: "first", name: "Lodge floor", z: 300 },
  ],
  rooms: [
    { id: "lounge", name: "Lounge", kind: "inside", floor: "first", box: { x0: 8, x1: 1340, z0: 300, z1: 580 } },
    { id: "boot", name: "Boot room", kind: "inside", floor: "first", box: { x0: 1356, x1: 1820, z0: 300, z1: 580 } },
    { id: "boiler", name: "Boiler room", kind: "inside", floor: "ground", box: { x0: 8, x1: 880, z0: 0, z1: 280 } },
    { id: "breaker", name: "Breaker room", kind: "inside", floor: "ground", box: { x0: 896, x1: 1820, z0: 0, z1: 280 } },
    { id: "garden", name: "Back garden", kind: "outside", floor: "ground", box: { x0: 1836, x1: 2720, z0: 0, z1: 300 } },
    { id: "unaccounted", name: "Unaccounted for", kind: "away" },
    { id: "missing", name: "Reported missing", kind: "away" },
  ],
  links: [
    { from: "lounge", to: "boot", kind: "door", path: [[1328, 306], [1368, 306]] },
    { from: "boot", to: "breaker", kind: "stairs", path: [[1440, 306], [1426, 306], [1516, 156], [1426, 6], [1440, 6]] },
    { from: "boiler", to: "breaker", kind: "door", path: [[868, 6], [908, 6]] },
    { from: "breaker", to: "garden", kind: "door", path: [[1808, 6], [1848, 6]] },
  ],
  people: {
    circle: { room: "lounge", x: 280, z: 306, mood: "idle" },
    triangle: { room: "lounge", x: 920, z: 306, mood: "idle" },
    square: { room: "boot", x: 1680, z: 306, mood: "idle" },
    rectangle: { room: "garden", x: 2150, z: 6, mood: "idle" },
  },
  looks: [
    { id: "lounge-fire", name: "Stone fireplace", room: "lounge", x: 610, z: 380, line: "Cracking birch logs throwing amber heat across the cedar floor." },
    { id: "lounge-window", name: "Alpine window", room: "lounge", x: 210, z: 515, line: "Crystal clear sky above the ridges. The snowfall stopped well before midnight." },
    { id: "boot-bench", name: "Boot bench", room: "boot", x: 1780, z: 350, line: "A tidy line of damp snow boots drying against the timber wall." },
    { id: "boot-stairs", name: "Cellar stairs", room: "boot", x: 1490, z: 340, line: "Steep wooden steps dropping down beside the electrical panels." },
    { id: "boiler-tank", name: "Old boiler", room: "boiler", x: 285, z: 120, line: "Chugging steadily to keep the lodge pipes from freezing solid." },
    { id: "boiler-pipes", name: "Copper pipes", room: "boiler", x: 520, z: 170, line: "Hot water feeds snaking straight up into the lounge hearth." },
    { id: "breaker-switches", name: "Fuse switches", room: "breaker", x: 1050, z: 120, line: "Nine heavy black toggles labelled in faded yellow tape." },
    { id: "breaker-floor", name: "Slate floor", room: "breaker", x: 1420, z: 75, line: "Cold wet boot prints fading slowly near the back garden door." },
    { id: "garden-snowman", name: "Garden snowman", room: "garden", x: 2380, z: 120, line: "Standing stiff and quiet in the settled snow with a battered black hat." },
    { id: "garden-pines", name: "Snowy pines", room: "garden", x: 2010, z: 185, line: "Not a flake falling now — just deep still powder draped over every branch." },
  ],
  ambience: {
    weather: "clear",
    time: "12:20 AM",
    lights: {
      lounge: "on",
      boot: "on",
      boiler: "dim",
      breaker: "dim",
      garden: "dim",
    },
  },
};
