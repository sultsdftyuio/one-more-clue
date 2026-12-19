import type { CaseWorld } from "@/lib/game/types";

/**
 * Case 003's building (Maison Lune at 9:45 PM) as anyone may see it in the browser.
 * Numbers match art/world/paint_cases.py at 2 px per cm.
 */
export const case003Building: Pick<CaseWorld, "plate" | "floors" | "rooms" | "links" | "people" | "looks" | "ambience"> = {
  plate: {
    layers: ["plate-0.webp", "plate-1.webp"],
    tiles: [
      { x: 0, w: 3456 },
      { x: 3456, w: 1744 },
    ],
    extent: { x0: -60, x1: 2540, z0: -70, z1: 780 },
    pxPerCm: 2,
    size: { w: 5200, h: 1700 },
  },
  floors: [
    { id: "ground", name: "Dining room", z: 0 },
    { id: "first", name: "Kitchen floor", z: 300 },
  ],
  rooms: [
    { id: "pastry", name: "Pastry", kind: "inside", floor: "first", box: { x0: 8, x1: 840, z0: 300, z1: 580 } },
    { id: "pass", name: "The pass", kind: "inside", floor: "first", box: { x0: 856, x1: 1660, z0: 300, z1: 580 } },
    { id: "store", name: "Storeroom", kind: "inside", floor: "first", box: { x0: 1676, x1: 2480, z0: 300, z1: 580 } },
    { id: "table1", name: "Table 1", kind: "inside", floor: "ground", box: { x0: 8, x1: 1220, z0: 0, z1: 280 } },
    { id: "table9", name: "Table 9", kind: "inside", floor: "ground", box: { x0: 1236, x1: 2480, z0: 0, z1: 280 } },
    { id: "never", name: "No nuts, ever", kind: "away" },
  ],
  links: [
    { from: "pastry", to: "pass", kind: "door", path: [[828, 306], [868, 306]] },
    { from: "pass", to: "store", kind: "door", path: [[1648, 306], [1688, 306]] },
    { from: "store", to: "table9", kind: "stairs", path: [[1760, 306], [1746, 306], [1836, 156], [1746, 6], [1760, 6]] },
    { from: "table1", to: "table9", kind: "door", path: [[1208, 6], [1248, 6]] },
  ],
  people: {
    triangle: { room: "pass", x: 1120, z: 306, mood: "idle" },
    square: { room: "table9", x: 1560, z: 6, mood: "idle" },
    circle: { room: "table1", x: 780, z: 6, mood: "idle" },
    rectangle: { room: "pastry", x: 340, z: 306, mood: "idle" },
  },
  looks: [
    { id: "pastry-oven", name: "Deck oven", room: "pastry", x: 132, z: 450, line: "Still radiating warm vanilla heat after evening service." },
    { id: "pastry-mixer", name: "Red stand mixer", room: "pastry", x: 482, z: 432, line: "Wiped gleaming clean, whisk resting beside a marble slab." },
    { id: "pass-lamps", name: "Heat lamps", room: "pass", x: 1280, z: 492, line: "Three brass lamps humming softly over the stainless steel pass." },
    { id: "pass-clock", name: "Kitchen clock", room: "pass", x: 1018, z: 526, line: "Quarter to ten. Service stopped the moment the ambulance arrived." },
    { id: "store-tins", name: "Oil tins", room: "store", x: 2150, z: 390, line: "Rows of neat olive oil tins and stacked copper saucepans." },
    { id: "store-stairs", name: "Service stairs", room: "store", x: 1835, z: 355, line: "Narrow back steps leading straight down to the dining room." },
    { id: "table1-window", name: "Street window", room: "table1", x: 225, z: 185, line: "Heavy velvet curtains framing a quiet Parisian lane at night." },
    { id: "table1-candle", name: "Table 1 candle", room: "table1", x: 520, z: 132, line: "A stub of beeswax still flickering beside an empty wine glass." },
    { id: "table9-candle", name: "Table 9 candle", room: "table9", x: 1429, z: 132, line: "The quiet corner booth favoured by regulars and critics alike." },
    { id: "table9-bar", name: "Cellar bar", room: "table9", x: 2240, z: 180, line: "Warmly lit shelves packed with dusty Burgundy bottles." },
  ],
  ambience: {
    weather: "clear",
    time: "9:45 PM",
    lights: {
      pastry: "on",
      pass: "on",
      store: "dim",
      table1: "on",
      table9: "dim",
    },
  },
};
