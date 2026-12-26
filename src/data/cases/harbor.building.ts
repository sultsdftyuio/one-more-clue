import type { CaseWorld } from "@/lib/game/types";

/**
 * Cozy Harbor Old Town Street — 4 Unique Buildings in Direction 1: Rainy Harbor Cinema!
 * Calibrated pixel-for-pixel from art/world/stitch_harbor_cinema.py (6400 x 1800 at 2 px/cm):
 *   1. Harbor FM 99.1 Radio       (records + studio)                 [weathered red brick, pink ON AIR neon, mast]
 *   2. Harbor Dock Alley          (alley)                            [foggy shipyard cranes, fishing trawler, streetlamp]
 *   3. HALDEN INNOVATION BLDG     (security + lobby + lab4 + corr)   [modern concrete/glass 2-story lab centerpiece]
 *   4. Harbor Pier                (pier)                             [coastal lighthouse beam, sailboat, string lights]
 *   5. Harbor Bakery & Bistro     (bakery + bistro)                  [warm amber brick oven, pastry display, candlelit loft]
 *   6. Black Cat Antiques         (antiques + attic)                 [mossy slate gable, emerald lamp, attic grand piano]
 */
export const harborBuilding: Pick<CaseWorld, "plate" | "floors" | "rooms" | "links" | "people" | "looks" | "ambience"> = {
  plate: {
    layers: ["plate-0.webp", "plate-1.webp"],
    tiles: [
      { x: 0, w: 3200 },
      { x: 3200, w: 3200 },
    ],
    extent: { x0: 0, x1: 3200, z0: -132, z1: 768 },
    pxPerCm: 2,
    size: { w: 6400, h: 1800 },
  },
  floors: [
    { id: "ground", name: "Street & Ground", z: 0 },
    { id: "first", name: "Upstairs", z: 278 },
  ],
  rooms: [
    // Building 1: Harbor FM 99.1 Radio Station
    { id: "records", name: "Vinyl Lounge", kind: "inside", floor: "ground", box: { x0: 64, x1: 530, z0: 0, z1: 256 } },
    { id: "studio", name: "Harbor FM Studio", kind: "inside", floor: "first", box: { x0: 64, x1: 530, z0: 278, z1: 525 } },
    // Open Rainy Harbor Dock Alley
    { id: "alley", name: "Harbor Dock Alley", kind: "outside", floor: "ground", box: { x0: 530, x1: 976, z0: 0, z1: 260 } },
    // Building 2: HALDEN INNOVATION BUILDING
    { id: "halden_security", name: "Halden · Security", kind: "inside", floor: "ground", box: { x0: 976, x1: 1256, z0: 0, z1: 256 } },
    { id: "halden_lobby", name: "Halden · Lobby", kind: "inside", floor: "ground", box: { x0: 1264, x1: 1564, z0: 0, z1: 256 } },
    { id: "halden_lab4", name: "Halden · Lab 4", kind: "inside", floor: "first", box: { x0: 976, x1: 1364, z0: 278, z1: 525 } },
    { id: "halden_corridor", name: "Halden · Corridor", kind: "inside", floor: "first", box: { x0: 1372, x1: 1564, z0: 278, z1: 525 } },
    // Open Harbor Pier
    { id: "pier", name: "Harbor Pier", kind: "outside", floor: "ground", box: { x0: 1564, x1: 2010, z0: 0, z1: 260 } },
    // Building 3: Harbor Bakery & Bistro
    { id: "bakery", name: "Harbor Bakery", kind: "inside", floor: "ground", box: { x0: 2010, x1: 2486, z0: 0, z1: 256 } },
    { id: "bistro", name: "Bistro Loft", kind: "inside", floor: "first", box: { x0: 2010, x1: 2486, z0: 278, z1: 520 } },
    // Narrow Black Cat Lane
    { id: "lane", name: "Black Cat Lane", kind: "outside", floor: "ground", box: { x0: 2486, x1: 2672, z0: 0, z1: 260 } },
    // Building 4: Black Cat Antiques
    { id: "antiques", name: "Black Cat Antiques", kind: "inside", floor: "ground", box: { x0: 2672, x1: 3156, z0: 0, z1: 256 } },
    { id: "attic", name: "Antique Attic", kind: "inside", floor: "first", box: { x0: 2672, x1: 3156, z0: 278, z1: 520 } },
  ],
  links: [
    // Continuous rainy ground-floor waterfront street across ALL 4 buildings!
    { from: "records", to: "alley", kind: "door", path: [[518, 6], [542, 6]] },
    { from: "alley", to: "halden_security", kind: "door", path: [[964, 6], [988, 6]] },
    { from: "halden_security", to: "halden_lobby", kind: "door", path: [[1244, 6], [1276, 6]] },
    { from: "halden_lobby", to: "pier", kind: "door", path: [[1552, 6], [1576, 6]] },
    { from: "pier", to: "bakery", kind: "door", path: [[1998, 6], [2022, 6]] },
    { from: "bakery", to: "lane", kind: "door", path: [[2474, 6], [2498, 6]] },
    { from: "lane", to: "antiques", kind: "door", path: [[2660, 6], [2684, 6]] },
    // Halden upstairs connecting door
    { from: "halden_lab4", to: "halden_corridor", kind: "door", path: [[1352, 284], [1384, 284]] },
    // Exact painted interior staircases inside ALL 4 buildings!
    { from: "records", to: "studio", kind: "stairs", path: [[470, 6], [496, 152], [392, 284]] },
    { from: "halden_lobby", to: "halden_corridor", kind: "stairs", path: [[1504, 6], [1448, 148], [1394, 284]] },
    { from: "bakery", to: "bistro", kind: "stairs", path: [[2424, 6], [2424, 150], [2424, 284]] },
    { from: "antiques", to: "attic", kind: "stairs", path: [[3088, 6], [3040, 148], [2992, 284]] },
  ],
  people: {
    circle: { room: "bakery", x: 2245, z: 6, mood: "idle" },         // Marco (Bear Baker)
    square: { room: "antiques", x: 2890, z: 6, mood: "idle" },       // Arthur (Barn Owl Antique Dealer)
    triangle: { room: "studio", x: 315, z: 284, mood: "idle" },      // Nora (Raven Radio DJ)
    rectangle: { room: "halden_lab4", x: 1170, z: 284, mood: "idle" }, // Clara (Fawn Robotics Engineer)
  },
  looks: [
    { id: "records-wall", name: "Vinyl archive", room: "records", x: 180, z: 120, line: "Floor-to-ceiling coastal jazz vinyls, crate bins, and framed gold records." },
    { id: "studio-desk", name: "ON AIR Console", room: "studio", x: 350, z: 370, line: "Twin reel-to-reel decks humming beneath the glowing pink ON AIR neon." },
    { id: "alley-cranes", name: "Harbor Dock Alley", room: "alley", x: 745, z: 120, line: "Rain drums on wooden pallets and wet cobbles while shipyard cranes loom in the fog." },
    { id: "halden-sec", name: "Security screens", room: "halden_security", x: 1090, z: 150, line: "Six glowing blue CCTV screens watching Halden and the rainy harbor curb." },
    { id: "halden-lab", name: "Lab 4 · Robotics Bench", room: "halden_lab4", x: 1140, z: 380, line: "Halden Innovation's flagship robotics arm, dual monitors, and blueprint whiteboard." },
    { id: "pier-lamp", name: "Harbor Pier lamp", room: "pier", x: 1855, z: 130, line: "Golden lamp light on wet stones while the coastal lighthouse sweeps through the storm." },
    { id: "bakery-oven", name: "Brick bread oven", room: "bakery", x: 2095, z: 110, line: "Roaring cedar fire — warm amber sanctuary cutting straight through the harbor rain." },
    { id: "bistro-tables", name: "Candlelit bistro", room: "bistro", x: 2250, z: 360, line: "Linen tablecloths, flickering candles, and rain streaking down the arched window." },
    { id: "antiques-clock", name: "Grandfather clock", room: "antiques", x: 2742, z: 145, line: "Carved mahogany clock ticking softly beside the glowing emerald banker's lamp." },
    { id: "antiques-piano", name: "Attic grand piano", room: "attic", x: 3010, z: 360, line: "Rosewood grand piano, brass telescope, and vintage leather trunks under the gables." },
  ],
  ambience: {
    weather: "rain",
    time: "11:40 PM",
    lights: {
      records: "on",
      studio: "dim",
      alley: "dim",
      halden_security: "dim",
      halden_lobby: "on",
      halden_lab4: "on",
      halden_corridor: "on",
      pier: "dim",
      bakery: "on",
      bistro: "on",
      lane: "dim",
      antiques: "dim",
      attic: "dim",
    },
  },
};
