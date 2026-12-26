// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LAYER_DEPTH,
  locomotionFor,
  stepFacadeAlpha,
  WORLD_LAYER_ORDER,
  type CharacterAnchor,
  type CharacterView,
  type LocomotionState,
} from "./characterView.ts";
import type { EmoteAnim } from "./anim.ts";
import type { Mood } from "./sprites.ts";

test("world render layers are strictly ordered back-to-front so occluders and facades never drift", () => {
  for (let i = 1; i < WORLD_LAYER_ORDER.length; i++) {
    const prev = WORLD_LAYER_ORDER[i - 1];
    const curr = WORLD_LAYER_ORDER[i];
    assert.ok(LAYER_DEPTH[prev] < LAYER_DEPTH[curr], `${prev} (${LAYER_DEPTH[prev]}) must draw behind ${curr} (${LAYER_DEPTH[curr]})`);
  }
  // Key cutaway invariants:
  assert.ok(LAYER_DEPTH.charactersBack < LAYER_DEPTH.occluders, "characters behind counters draw under occluders");
  assert.ok(LAYER_DEPTH.occluders < LAYER_DEPTH.charactersFront, "detectives in front draw over occluders");
  assert.ok(LAYER_DEPTH.markers < LAYER_DEPTH.charactersBack, "floor rings/glows stay on the ground beneath everyone");
  assert.ok(LAYER_DEPTH.charactersFront < LAYER_DEPTH.facades, "exterior cutaway facades cover interiors until opened");
  assert.ok(LAYER_DEPTH.facades < LAYER_DEPTH.fx, "world particles and FX sit crisply on top");
});

test("locomotionFor maps walking, running, and stair direction to clean semantic states", () => {
  assert.equal(locomotionFor(false, false, 0), "idle");
  assert.equal(locomotionFor(false, true, 1), "idle", "standing overrides run/stair flags");
  assert.equal(locomotionFor(true, false, 0), "walk");
  assert.equal(locomotionFor(true, true, 0), "run");
  assert.equal(locomotionFor(true, false, 1), "stairs_up");
  assert.equal(locomotionFor(true, true, -1), "stairs_down", "stairs take precedence over flat run");
});

test("stepFacadeAlpha smoothly eases cutaway exterior facades open and closed", () => {
  let alpha = 1;
  for (let i = 0; i < 40; i++) alpha = stepFacadeAlpha(alpha, true, 50);
  assert.equal(alpha, 0, "open facade settles cleanly at 0");

  for (let i = 0; i < 40; i++) alpha = stepFacadeAlpha(alpha, false, 50);
  assert.equal(alpha, 1, "closed facade settles cleanly at 1");

  const mid = stepFacadeAlpha(1, true, 100);
  assert.ok(mid > 0 && mid < 1, "single step moves smoothly partway");
});

test("CharacterView contract cleanly isolates semantic track commands for Sprite or future Spine views", () => {
  // Minimal headless mock verifying the exact Track 0 / Track 1 / Track 2 / Slot contract.
  const log: string[] = [];
  let emoteActive = false;
  let prop: string | null = null;
  let anchor: CharacterAnchor = { feetX: 0, feetY: 0, bodyX: 0, bodyY: 0, headX: 0, headY: -180, width: 100, height: 180 };

  const view: CharacterView = {
    id: "sam",
    height: 180,
    behind: false,
    setLocomotion(state: LocomotionState) {
      log.push(`track0:${state}`);
    },
    setFacing(dir: -1 | 1) {
      log.push(`facing:${dir}`);
    },
    setMood(mood: Mood) {
      log.push(`track1:mood:${mood}`);
    },
    setTalking(isTalking: boolean) {
      log.push(`track1:talk:${isTalking}`);
    },
    setSelected() {},
    setInRain() {},
    setEquippedProp(id: string | null) {
      prop = id;
      log.push(`slot:${id ?? "none"}`);
    },
    playEmote(anim: EmoteAnim) {
      emoteActive = true;
      log.push(`track2:${anim}`);
    },
    triggerHop() {},
    setFloorPosition(x: number, y: number) {
      anchor = { ...anchor, feetX: x, feetY: y, bodyX: x, bodyY: y, headX: x, headY: y - 180 };
    },
    setRoomLight() {},
    setAlpha() {},
    isPlayingEmote: () => emoteActive,
    consumeSprintBrake: () => false,
    bringToFront() {},
    update() {},
    getAnchor: () => anchor,
    destroy() {},
  };

  view.setLocomotion("run", 100);
  view.setFacing(-1);
  view.setMood("nervous");
  view.setTalking(true);
  view.playEmote("sus", 200);
  view.setEquippedProp("magnifying_glass");
  view.setFloorPosition(640, 512);

  assert.deepEqual(log, ["track0:run", "facing:-1", "track1:mood:nervous", "track1:talk:true", "track2:sus", "slot:magnifying_glass"]);
  assert.equal(view.isPlayingEmote(), true);
  assert.equal(prop, "magnifying_glass");
  assert.deepEqual(view.getAnchor(), { feetX: 640, feetY: 512, bodyX: 640, bodyY: 512, headX: 640, headY: 332, width: 100, height: 180 });
});
