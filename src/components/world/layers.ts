/**
 * Strict Phaser 4 render-layer architecture for the world scene.
 *
 * Every visual band sits in its own `Phaser.GameObjects.Layer` ordered strictly back-to-front
 * by `LAYER_DEPTH`. Grouping objects into first-class Phaser 4 Layers guarantees:
 *   1. Deterministic depth sorting (counters always occlude `charactersBack`, never `charactersFront`).
 *   2. Zero z-order drift when adding Spine 2D skeletons, dynamic props, or Rewind ghosts.
 *   3. Ready-made attachment points for Phaser 4 WebGL Filters (Bloom, ColorMatrix, Vignette)
 *      once the painted Vertical Slice art arrives.
 *   4. Smooth cutaway exterior facade reveals (`FacadeRevealController`) when detectives enter rooms.
 */
import * as Phaser from "phaser";
import { LAYER_DEPTH, stepFacadeAlpha, type WorldLayerName } from "@/lib/world/characterView";

export type WorldRenderLayers = Record<WorldLayerName, Phaser.GameObjects.Layer>;

export function createWorldLayers(scene: Phaser.Scene): WorldRenderLayers {
  return {
    backdrop: scene.add.layer().setDepth(LAYER_DEPTH.backdrop),
    interiors: scene.add.layer().setDepth(LAYER_DEPTH.interiors),
    ambience: scene.add.layer().setDepth(LAYER_DEPTH.ambience),
    markers: scene.add.layer().setDepth(LAYER_DEPTH.markers),
    charactersBack: scene.add.layer().setDepth(LAYER_DEPTH.charactersBack),
    occluders: scene.add.layer().setDepth(LAYER_DEPTH.occluders),
    charactersFront: scene.add.layer().setDepth(LAYER_DEPTH.charactersFront),
    ghosts: scene.add.layer().setDepth(LAYER_DEPTH.ghosts),
    facades: scene.add.layer().setDepth(LAYER_DEPTH.facades),
    fx: scene.add.layer().setDepth(LAYER_DEPTH.fx),
  };
}

type FacadeEntry = {
  roomId: string;
  object: Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.Components.Visible;
  alpha: number;
};

/**
 * Manages optional exterior building facade cutouts in the `facades` layer:
 * when any tracked detective enters a room, that room's exterior facade smoothly fades open (`alpha -> 0`);
 * when they leave, it gently closes back (`alpha -> 1`).
 */
export class FacadeRevealController {
  private readonly entries: FacadeEntry[] = [];
  private readonly openRooms = new Set<string>();

  register(
    roomId: string,
    object: Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.Components.Visible,
    layer: Phaser.GameObjects.Layer,
  ) {
    layer.add(object);
    this.entries.push({ roomId, object, alpha: 1 });
  }

  /** Set which rooms should currently be revealed (open). */
  setOpenRooms(rooms: Iterable<string>) {
    this.openRooms.clear();
    for (const r of rooms) this.openRooms.add(r);
  }

  update(dtMs: number, immediate = false) {
    for (const e of this.entries) {
      const open = this.openRooms.has(e.roomId);
      e.alpha = immediate ? (open ? 0 : 1) : stepFacadeAlpha(e.alpha, open, dtMs);
      e.object.setAlpha(e.alpha);
      e.object.setVisible(e.alpha > 0.01);
    }
  }
}
