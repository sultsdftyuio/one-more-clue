import type { CaseWorld } from "@/lib/game/types";
import { case003Building } from "./case-003.building.ts";

/**
 * Case 003's world (Maison Lune): server-only spots, side jobs and sore spots.
 */
export const case003World: CaseWorld = {
  ...case003Building,
  spots: [
    // Pastry
    { id: "pastry-wall", name: "Pastry station, on film", room: "pastry", x: 560, z: 525, kind: "view", evidence: ["photo-pastry"], roles: ["photographer"] },
    { id: "pastry-shelf", name: "Pastry shelf & letter", room: "pastry", x: 720, z: 435, kind: "object", evidence: ["ruth-letter"], roles: ["archivist"] },
    // The pass
    { id: "pass-allergen", name: "Allergen sheet", room: "pass", x: 945, z: 485, kind: "object", evidence: ["allergen-sheet"], roles: ["tech"] },
    { id: "pass-rail", name: "Kitchen ticket rail", room: "pass", x: 1260, z: 522, kind: "device", evidence: ["ticket-log"], roles: ["tech"] },
    { id: "pass-terminal", name: "Pass log terminal", room: "pass", x: 1260, z: 410, kind: "device", evidence: ["pass-log"], roles: ["tech"] },
    { id: "pass-camera", name: "Overhead pass camera", room: "pass", x: 1530, z: 515, kind: "view", evidence: ["pass-camera"], roles: ["photographer"] },
    { id: "pass-rules", name: "Framed house rules", room: "pass", x: 1595, z: 425, kind: "object", evidence: ["house-rules"], roles: ["archivist"] },
    // Storeroom
    { id: "store-firstaid", name: "First-aid cabinet", room: "store", x: 1980, z: 480, kind: "object", evidence: ["first-aid"], roles: ["tech"] },
    { id: "store-shelf", name: "Staff medical folder", room: "store", x: 2150, z: 465, kind: "object", evidence: ["staff-medical"], roles: ["archivist"] },
    { id: "store-log", name: "Storeroom clipboard", room: "store", x: 2340, z: 430, kind: "object", evidence: ["storeroom-log"], roles: ["tech"] },
    // Table 1
    { id: "table1-clip", name: "Paramedics' note", room: "table1", x: 200, z: 165, kind: "object", evidence: ["paramedic-note"], roles: ["archivist"] },
    { id: "table1-photo", name: "Table 1, as the photo saw it", room: "table1", x: 490, z: 225, kind: "view", evidence: ["photo-table1"], roles: ["photographer"] },
    { id: "table1-lectern", name: "Booking lectern", room: "table1", x: 1100, z: 130, kind: "device", evidence: ["booking"], roles: ["tech"] },
    // Table 9
    { id: "table9-laptop", name: "Bar laptop", room: "table9", x: 2065, z: 140, kind: "device", evidence: ["sale-email"], roles: ["tech"] },
    { id: "table9-photo", name: "Table 9, on film", room: "table9", x: 2160, z: 225, kind: "view", evidence: ["photo-table9"], roles: ["photographer"] },
    { id: "table9-desk", name: "Bertrand's calendar", room: "table9", x: 2350, z: 145, kind: "device", evidence: ["bertrand-calendar"], roles: ["tech"] },
    // Side jobs
    { id: "job-espresso", name: "Espresso machine", room: "table9", x: 2230, z: 118, kind: "sidejob" },
    { id: "job-crate", name: "Delivery crate", room: "store", x: 2295, z: 345, kind: "sidejob" },
    { id: "job-bench", name: "Marble slab", room: "pastry", x: 560, z: 380, kind: "sidejob" },
    { id: "job-window", name: "Service bell", room: "pass", x: 1500, z: 395, kind: "sidejob" },
  ],
  sideJobs: [
    { id: "coffee-bistro", game: "coffee-run", spot: "job-espresso", help: "coffee" },
    { id: "pack-crate", game: "pack-case", spot: "job-crate", help: "lightbulb" },
    { id: "tea-ruth", game: "tea", spot: "job-bench", help: "sore-spot", suspect: "rectangle" },
    { id: "breathe-amelie", game: "breathe", spot: "job-window", help: "sore-spot", suspect: "triangle" },
    { id: "race-olu", game: "race", spot: "job-espresso", help: "sore-spot", suspect: "circle" },
    { id: "penalty-bertrand", game: "penalty", spot: "job-crate", help: "sore-spot", suspect: "square" },
  ],
  soreSpots: {
    triangle: { topic: "the gold leaf", about: ["question-amelie-gold", "crack-amelie-outside"] },
    square: { topic: "the sale", about: ["question-bertrand-buyer", "crack-bertrand-sale"] },
    circle: { topic: "the plates", about: ["question-olu-swap", "question-olu-wine"] },
    rectangle: { topic: "the storeroom", about: ["question-ruth-nuts", "question-olu-storeroom"] },
  },
};
