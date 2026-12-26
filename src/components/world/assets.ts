/**
 * Each painted building's pictures (made by scripts/world-assets.py). Static imports give the files
 * content-hashed URLs, so phones cache them for good and a repaint is fetched fresh.
 */
import case001CorridorBench from "@/assets/world/case-001/front/corridor-bench.webp";
import case001Desk from "@/assets/world/case-001/front/desk.webp";
import case001LabBench from "@/assets/world/case-001/front/lab-bench.webp";
import case001LabChair from "@/assets/world/case-001/front/lab-chair.webp";
import case001LaserCutter from "@/assets/world/case-001/front/laser-cutter.webp";
import case001PrinterBench from "@/assets/world/case-001/front/printer-bench.webp";
import case001Stool from "@/assets/world/case-001/front/stool.webp";
import case001WaterCooler from "@/assets/world/case-001/front/water-cooler.webp";
import case001Plate0 from "@/assets/world/case-001/plate-0.webp";
import case001Plate1 from "@/assets/world/case-001/plate-1.webp";
import case001PlateMap from "@/assets/world/case-001/plate-map.webp";
import case001Cast0 from "@/assets/world/case-001/cast-0.webp";
import case001Cast1 from "@/assets/world/case-001/cast-1.webp";
import case002Plate0 from "@/assets/world/case-002/plate-0.webp";
import case002Plate1 from "@/assets/world/case-002/plate-1.webp";
import case002PlateMap from "@/assets/world/case-002/plate-map.webp";
import case002Cast0 from "@/assets/world/case-002/cast-0.webp";
import case002Cast1 from "@/assets/world/case-002/cast-1.webp";
import case002StudioADesk from "@/assets/world/case-002/front/studioA-desk.webp";
import case002ControlDesk from "@/assets/world/case-002/front/control-desk.webp";
import case002GreenSofa from "@/assets/world/case-002/front/green-sofa.webp";
import case003Plate0 from "@/assets/world/case-003/plate-0.webp";
import case003Plate1 from "@/assets/world/case-003/plate-1.webp";
import case003PlateMap from "@/assets/world/case-003/plate-map.webp";
import case003Cast0 from "@/assets/world/case-003/cast-0.webp";
import case003Cast1 from "@/assets/world/case-003/cast-1.webp";
import case003PastryIsland from "@/assets/world/case-003/front/pastry-island.webp";
import case003PassCounter from "@/assets/world/case-003/front/pass-counter.webp";
import case003Table9Bar from "@/assets/world/case-003/front/table9-bar.webp";
import case004Plate0 from "@/assets/world/case-004/plate-0.webp";
import case004Plate1 from "@/assets/world/case-004/plate-1.webp";
import case004PlateMap from "@/assets/world/case-004/plate-map.webp";
import case004Cast0 from "@/assets/world/case-004/cast-0.webp";
import case004Cast1 from "@/assets/world/case-004/cast-1.webp";
import case004LoungeTable from "@/assets/world/case-004/front/lounge-table.webp";
import case004BootBench from "@/assets/world/case-004/front/boot-bench.webp";
import case004BoilerDesk from "@/assets/world/case-004/front/boiler-desk.webp";
import harborPlate0 from "@/assets/world/harbor/plate-0.webp";
import harborPlate1 from "@/assets/world/harbor/plate-1.webp";
import harborPlateMap from "@/assets/world/harbor/plate-map.webp";
import harborAlleyLamp from "@/assets/world/harbor/front/alley-lamp.webp";
import harborPierLamp from "@/assets/world/harbor/front/pier-lamp.webp";
import harborStudioConsole from "@/assets/world/harbor/front/studio-console.webp";
import harborHaldenDesk from "@/assets/world/harbor/front/halden-desk.webp";
import harborBakeryCounter from "@/assets/world/harbor/front/bakery-counter.webp";
import harborAntiquesCounter from "@/assets/world/harbor/front/antiques-counter.webp";
import nitwPlate0 from "@/assets/world/harbor/nitw-plate-0.webp";
import nitwPlate1 from "@/assets/world/harbor/nitw-plate-1.webp";
import nitwPlateMap from "@/assets/world/harbor/nitw-plate-map.webp";
import nitwAlleyLamp from "@/assets/world/harbor/nitw-front/alley-lamp.webp";
import nitwPierLamp from "@/assets/world/harbor/nitw-front/pier-lamp.webp";
import nitwStudioConsole from "@/assets/world/harbor/nitw-front/studio-console.webp";
import nitwHaldenDesk from "@/assets/world/harbor/nitw-front/halden-desk.webp";
import nitwBakeryCounter from "@/assets/world/harbor/nitw-front/bakery-counter.webp";
import nitwAntiquesCounter from "@/assets/world/harbor/nitw-front/antiques-counter.webp";
import harborCast0 from "@/assets/world/harbor/cast-0.webp";
import harborCast1 from "@/assets/world/harbor/cast-1.webp";
import type { WorldArt } from "./scene";

const ART: Record<string, WorldArt> = {
  "case-001": {
    // The plate's two tiles, left to right (case-001.building.ts places them).
    plates: [case001Plate0.src, case001Plate1.src],
    plateMap: case001PlateMap.src,
    // The characters (art/world/cast_sprites.py), in the order src/lib/world/sprites.ts lists them.
    sheets: [case001Cast0.src, case001Cast1.src],
    // The front layer: furniture drawn over whoever stands behind it (plates.ts lists the same ids).
    occluders: {
      desk: case001Desk.src,
      "lab-bench": case001LabBench.src,
      "lab-chair": case001LabChair.src,
      "printer-bench": case001PrinterBench.src,
      stool: case001Stool.src,
      "laser-cutter": case001LaserCutter.src,
      "corridor-bench": case001CorridorBench.src,
      "water-cooler": case001WaterCooler.src,
    },
  },
  "case-002": {
    plates: [case002Plate0.src, case002Plate1.src],
    plateMap: case002PlateMap.src,
    sheets: [case002Cast0.src, case002Cast1.src],
    occluders: {
      "studioA-desk": case002StudioADesk.src,
      "control-desk": case002ControlDesk.src,
      "green-sofa": case002GreenSofa.src,
    },
  },
  "case-003": {
    plates: [case003Plate0.src, case003Plate1.src],
    plateMap: case003PlateMap.src,
    sheets: [case003Cast0.src, case003Cast1.src],
    occluders: {
      "pastry-island": case003PastryIsland.src,
      "pass-counter": case003PassCounter.src,
      "table9-bar": case003Table9Bar.src,
    },
  },
  "case-004": {
    plates: [case004Plate0.src, case004Plate1.src],
    plateMap: case004PlateMap.src,
    sheets: [case004Cast0.src, case004Cast1.src],
    occluders: {
      "lounge-table": case004LoungeTable.src,
      "boot-bench": case004BootBench.src,
      "boiler-desk": case004BoilerDesk.src,
    },
  },
  harbor: {
    plates: [harborPlate0.src, harborPlate1.src],
    plateMap: harborPlateMap.src,
    sheets: [harborCast0.src, harborCast1.src],
    occluders: {
      "alley-lamp": harborAlleyLamp.src,
      "pier-lamp": harborPierLamp.src,
      "studio-console": harborStudioConsole.src,
      "halden-desk": harborHaldenDesk.src,
      "bakery-counter": harborBakeryCounter.src,
      "antiques-counter": harborAntiquesCounter.src,
    },
  },
  "harbor-nitw": {
    plates: [nitwPlate0.src, nitwPlate1.src],
    plateMap: nitwPlateMap.src,
    sheets: [harborCast0.src, harborCast1.src],
    occluders: {
      "alley-lamp": nitwAlleyLamp.src,
      "pier-lamp": nitwPierLamp.src,
      "studio-console": nitwStudioConsole.src,
      "halden-desk": nitwHaldenDesk.src,
      "bakery-counter": nitwBakeryCounter.src,
      "antiques-counter": nitwAntiquesCounter.src,
    },
  },
};

export const worldArt = (caseId: string): WorldArt | null => ART[caseId] ?? null;
