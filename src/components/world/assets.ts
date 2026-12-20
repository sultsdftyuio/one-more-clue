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
};

export const worldArt = (caseId: string): WorldArt | null => ART[caseId] ?? null;
