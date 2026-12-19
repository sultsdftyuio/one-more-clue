import type { CaseWorld } from "@/lib/game/types";

/**
 * Case 002's building (KNHT 99.1 FM at 12:15 AM) as anyone may see it in the browser.
 * Numbers match art/world/paint_cases.py at 2 px per cm.
 */
export const case002Building: Pick<CaseWorld, "plate" | "floors" | "rooms" | "links" | "people" | "looks" | "ambience"> = {
  plate: {
    layers: ["plate-0.webp", "plate-1.webp"],
    tiles: [
      { x: 0, w: 3736 },
      { x: 3736, w: 1864 },
    ],
    extent: { x0: -60, x1: 2740, z0: -70, z1: 780 },
    pxPerCm: 2,
    size: { w: 5600, h: 1700 },
  },
  floors: [
    { id: "ground", name: "Ground floor", z: 0 },
    { id: "first", name: "First floor", z: 300 },
  ],
  rooms: [
    { id: "studioA", name: "Studio A", kind: "inside", floor: "first", box: { x0: 8, x1: 720, z0: 300, z1: 580 } },
    { id: "control", name: "Control room", kind: "inside", floor: "first", box: { x0: 736, x1: 1260, z0: 300, z1: 580 } },
    { id: "studioB", name: "Studio B", kind: "inside", floor: "first", box: { x0: 1276, x1: 1800, z0: 300, z1: 580 } },
    { id: "green", name: "Green room", kind: "inside", floor: "ground", box: { x0: 8, x1: 720, z0: 0, z1: 280 } },
    { id: "corridor", name: "Corridor", kind: "inside", floor: "ground", box: { x0: 736, x1: 1800, z0: 0, z1: 280 } },
    { id: "back", name: "Out back", kind: "outside", floor: "ground", box: { x0: 1816, x1: 2260, z0: 0, z1: 300 } },
    { id: "carpark", name: "Car park", kind: "outside", floor: "ground", box: { x0: 2260, x1: 2720, z0: 0, z1: 300 } },
    { id: "never", name: "Never came in", kind: "away" },
    { id: "taken", name: "Taken away", kind: "away" },
  ],
  links: [
    { from: "studioA", to: "control", kind: "door", path: [[708, 306], [748, 306]] },
    { from: "control", to: "studioB", kind: "door", path: [[1248, 306], [1288, 306]] },
    { from: "control", to: "corridor", kind: "stairs", path: [[820, 306], [806, 306], [896, 156], [806, 6], [820, 6]] },
    { from: "green", to: "corridor", kind: "door", path: [[708, 6], [748, 6]] },
    { from: "corridor", to: "back", kind: "door", path: [[1788, 6], [1828, 6]] },
    { from: "back", to: "carpark", kind: "door", path: [[2248, 6], [2272, 6]] },
  ],
  people: {
    square: { room: "studioA", x: 240, z: 306, mood: "idle" },
    triangle: { room: "control", x: 1120, z: 306, mood: "idle" },
    circle: { room: "corridor", x: 1320, z: 6, mood: "idle" },
    rectangle: { room: "green", x: 420, z: 6, mood: "idle" },
  },
  looks: [
    { id: "studioA-foam", name: "Acoustic foam", room: "studioA", x: 82, z: 485, line: "Dusty grey wedges soaking up every cough and hum in the booth." },
    { id: "studioA-onair", name: "ON AIR box", room: "studioA", x: 367, z: 548, line: "Glowing a stubborn red even though the station went dead quiet at midnight." },
    { id: "control-glass", name: "Control glass", room: "control", x: 830, z: 465, line: "Thick double glazing looking straight back into the broadcast booth." },
    { id: "control-meters", name: "Level meters", room: "control", x: 1055, z: 370, line: "Tiny amber needles sitting flat at zero." },
    { id: "studioB-vinyl", name: "Vinyl shelf", room: "studioB", x: 1365, z: 470, line: "Crate after crate of classic soul, synth-pop, and worn promo 45s." },
    { id: "studioB-sticker", name: "99.1 decal", room: "studioB", x: 1748, z: 470, line: "Peeling gold station sticker from KNHT's glory days." },
    { id: "green-kettle", name: "Green room kettle", room: "green", x: 560, z: 126, line: "Still slightly warm from someone's midnight cuppa." },
    { id: "green-sofa", name: "Velvet sofa", room: "green", x: 205, z: 75, line: "Sagging cushions worn by decades of guest bands and sleepy DJs." },
    { id: "corridor-board", name: "Shift rota board", room: "corridor", x: 1215, z: 195, line: "Handwritten overnight shifts, competition flyers, and a takeaway menu." },
    { id: "corridor-bench", name: "Waiting bench", room: "corridor", x: 1620, z: 55, line: "Scuffed oak bench outside the back fire door." },
    { id: "back-fence", name: "Back fence", room: "back", x: 1900, z: 120, line: "Chain-link fencing rattling softly in the night breeze." },
    { id: "back-pallet", name: "Empty pallet", room: "back", x: 2185, z: 50, line: "Left behind from last week's flyer delivery." },
    { id: "carpark-sedan", name: "Parked sedan", room: "carpark", x: 2450, z: 72, line: "Dark blue saloon sitting cold in bay one under the sodium lamp." },
    { id: "carpark-lamp", name: "Car park lamp", room: "carpark", x: 2345, z: 240, line: "Humming softly and casting a yellow pool over the wet tarmac." },
  ],
  ambience: {
    weather: "clear",
    time: "12:15 AM",
    lights: {
      studioA: "on",
      control: "dim",
      studioB: "dim",
      green: "on",
      corridor: "on",
      back: "dim",
      carpark: "dim",
    },
  },
};
