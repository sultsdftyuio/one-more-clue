import type { CaseWorld } from "@/lib/game/types";
import { case004Building } from "./case-004.building.ts";

/**
 * Case 004's world (Pinecrest Lodge): server-only spots, side jobs and sore spots.
 */
export const case004World: CaseWorld = {
  ...case004Building,
  spots: [
    // Lounge
    { id: "lounge-guestbook", name: "Front desk book", room: "lounge", x: 120, z: 430, kind: "object", evidence: ["front-desk"], roles: ["archivist"] },
    { id: "lounge-table", name: "Valuation folder", room: "lounge", x: 445, z: 400, kind: "object", evidence: ["valuation"], roles: ["archivist"] },
    { id: "lounge-mantel", name: "Countdown photo", room: "lounge", x: 680, z: 525, kind: "view", evidence: ["photo-countdown"], roles: ["photographer"] },
    { id: "lounge-case", name: "Display case alarm", room: "lounge", x: 780, z: 435, kind: "device", evidence: ["case-alarm"], roles: ["tech"] },
    { id: "lounge-tripod", name: "Lily's tripod phone", room: "lounge", x: 1245, z: 465, kind: "view", evidence: ["video-still"], roles: ["photographer"] },
    // Boot room
    { id: "boot-reader", name: "Boot room door log", room: "boot", x: 1410, z: 440, kind: "device", evidence: ["door-log"], roles: ["tech"] },
    { id: "boot-keys", name: "Keycard pegboard", room: "boot", x: 1550, z: 465, kind: "object", evidence: ["keycard-register"], roles: ["archivist"] },
    // Boiler room
    { id: "boiler-gauge", name: "Boiler gauge log", room: "boiler", x: 340, z: 180, kind: "device", evidence: ["boiler-log"], roles: ["tech"] },
    { id: "boiler-desk", name: "Alpine Bank letter", room: "boiler", x: 690, z: 120, kind: "object", evidence: ["bank-letter"], roles: ["tech"] },
    // Breaker room
    { id: "breaker-panel", name: "Lodge power log", room: "breaker", x: 1030, z: 180, kind: "device", evidence: ["power-log"], roles: ["tech"] },
    { id: "breaker-chart", name: "Alpine Power outage map", room: "breaker", x: 1320, z: 185, kind: "device", evidence: ["grid-report"], roles: ["tech"] },
    // Back garden
    { id: "garden-frame", name: "Back garden, on film", room: "garden", x: 2380, z: 220, kind: "view", evidence: ["photo-garden"], roles: ["photographer"] },
    { id: "garden-weather", name: "Weather station", room: "garden", x: 2610, z: 210, kind: "device", evidence: ["weather-station"], roles: ["tech"] },
    // Side jobs
    { id: "job-kettle", name: "Cocoa pot", room: "lounge", x: 390, z: 345, kind: "sidejob" },
    { id: "job-fuse", name: "Spare fuse box", room: "breaker", x: 1015, z: 92, kind: "sidejob" },
    { id: "job-boots", name: "Boot rack", room: "boot", x: 1755, z: 355, kind: "sidejob" },
    { id: "job-valve", name: "Pressure valve", room: "boiler", x: 525, z: 110, kind: "sidejob" },
  ],
  sideJobs: [
    { id: "cocoa-lounge", game: "coffee-run", spot: "job-kettle", help: "coffee" },
    { id: "rewire-lodge", game: "rewire", spot: "job-fuse", help: "lightbulb" },
    { id: "tea-otto", game: "tea", spot: "job-kettle", help: "sore-spot", suspect: "circle" },
    { id: "breathe-lily", game: "breathe", spot: "job-boots", help: "sore-spot", suspect: "triangle" },
    { id: "race-reginald", game: "race", spot: "job-boots", help: "sore-spot", suspect: "square" },
    { id: "penalty-greta", game: "penalty", spot: "job-valve", help: "sore-spot", suspect: "rectangle" },
  ],
  soreSpots: {
    circle: { topic: "the fuse box", about: ["crack-otto-fusebox", "question-otto-power"] },
    triangle: { topic: "the snowman", about: ["question-lily-snowman", "photo-countdown"] },
    square: { topic: "the case key", about: ["question-reginald-key", "question-reginald-outside"] },
    rectangle: { topic: "her keycard", about: ["question-greta-card", "keycard-register"] },
  },
};
