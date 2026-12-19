import type { CaseWorld } from "@/lib/game/types";
import { case002Building } from "./case-002.building.ts";

/**
 * Case 002's world (KNHT 99.1 FM): server-only spots, side jobs and sore spots.
 */
export const case002World: CaseWorld = {
  ...case002Building,
  spots: [
    // Studio A
    { id: "studioA-desk", name: "Studio A booth controls", room: "studioA", x: 475, z: 430, kind: "device", evidence: ["booth-log"], roles: ["tech"] },
    { id: "studioA-table", name: "Jackpot sign-out table", room: "studioA", x: 615, z: 405, kind: "object", evidence: ["jackpot-sheet"], roles: ["archivist"] },
    { id: "studioA-wall", name: "Studio A, as the photo saw it", room: "studioA", x: 370, z: 530, kind: "view", evidence: ["photo-booth"], roles: ["photographer"] },
    { id: "studioA-reader", name: "Studio A door reader", room: "studioA", x: 690, z: 430, kind: "device", evidence: ["door-log"], roles: ["tech"] },
    // Control room
    { id: "control-tape", name: "Safety tape deck", room: "control", x: 920, z: 522, kind: "device", evidence: ["safety-tape"], roles: ["archivist"] },
    { id: "control-tx", name: "Transmitter log rack", room: "control", x: 1055, z: 525, kind: "device", evidence: ["transmitter-log"], roles: ["tech"] },
    { id: "control-rack", name: "Rack monitor", room: "control", x: 1222, z: 470, kind: "device", evidence: ["rack-monitor"], roles: ["tech"] },
    // Studio B
    { id: "studioB-desk", name: "Winner's inbox", room: "studioB", x: 1490, z: 428, kind: "device", evidence: ["winner-message"], roles: ["archivist"] },
    { id: "studioB-terminal", name: "Backup terminal", room: "studioB", x: 1640, z: 425, kind: "device", evidence: ["spinkings"], roles: ["tech"] },
    // Green room
    { id: "green-table", name: "Darla's side table", room: "green", x: 150, z: 105, kind: "device", evidence: ["darla-phone"], roles: ["tech"] },
    { id: "green-poster", name: "The green room, on film", room: "green", x: 245, z: 225, kind: "view", evidence: ["photo-greenroom"], roles: ["photographer"] },
    // Corridor
    { id: "corridor-photo", name: "The corridor, on film", room: "corridor", x: 1215, z: 230, kind: "view", evidence: ["photo-corridor"], roles: ["photographer"] },
    { id: "corridor-radio", name: "Staff radio charger", room: "corridor", x: 1420, z: 218, kind: "device", evidence: ["staff-radio"], roles: ["archivist"] },
    { id: "corridor-fire", name: "Fire exit reader", room: "corridor", x: 1765, z: 135, kind: "device", evidence: ["fire-door"], roles: ["tech"] },
    // Out back & Car park
    { id: "back-crate", name: "Dumpster & receipt", room: "back", x: 2040, z: 115, kind: "object", evidence: ["balaclava-receipt"], roles: ["tech"] },
    { id: "carpark-cam", name: "Car park pole camera", room: "carpark", x: 2560, z: 245, kind: "device", evidence: ["cctv-carpark"], roles: ["tech"] },
    // Side jobs
    { id: "job-kettle", name: "Green room kettle", room: "green", x: 560, z: 130, kind: "sidejob" },
    { id: "job-vinyl", name: "Vinyl crate", room: "studioB", x: 1365, z: 420, kind: "sidejob" },
    { id: "job-console", name: "Patch bay", room: "control", x: 845, z: 390, kind: "sidejob" },
    { id: "job-mic", name: "Spare mic stand", room: "studioA", x: 520, z: 350, kind: "sidejob" },
  ],
  sideJobs: [
    { id: "coffee-green", game: "coffee-run", spot: "job-kettle", help: "coffee" },
    { id: "rewire-bay", game: "rewire", spot: "job-console", help: "lightbulb" },
    { id: "tea-darla", game: "tea", spot: "job-kettle", help: "sore-spot", suspect: "rectangle" },
    { id: "breathe-tess", game: "breathe", spot: "job-console", help: "sore-spot", suspect: "triangle" },
    { id: "race-gus", game: "race", spot: "job-vinyl", help: "sore-spot", suspect: "circle" },
    { id: "penalty-vince", game: "penalty", spot: "job-mic", help: "sore-spot", suspect: "square" },
  ],
  soreSpots: {
    square: { topic: "the cables", about: ["crack-vince-cables", "question-gus-cables"] },
    triangle: { topic: "the blind", about: ["question-tess-blind", "question-tess-glass"] },
    circle: { topic: "the green room", about: ["question-gus-greenroom", "question-gus-where"] },
    rectangle: { topic: "the balaclava", about: ["question-darla-balaclava", "darla-phone"] },
  },
};
