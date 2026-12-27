import test from "node:test";
import assert from "node:assert/strict";
import { emoteSpec, faceSpec, fitRigbyScale, locomotionSpec, resolveRigbyAnim, rgbToUnitTint } from "./rigbyView.ts";

test("resolveRigbyAnim prefers exact case-insensitive matches then partial matches", () => {
  const anims = ["Idle_Loop", "walk_cycle", "Wave", "jump"];
  assert.equal(resolveRigbyAnim(anims, ["wave", "hello"]), "Wave");
  assert.equal(resolveRigbyAnim(anims, ["walk", "run"]), "walk_cycle");
  assert.equal(resolveRigbyAnim(anims, ["idle"]), "Idle_Loop");
  assert.equal(resolveRigbyAnim(anims, ["nonexistent"]), null);
});

test("locomotionSpec, faceSpec, and emoteSpec map CharacterView semantics cleanly", () => {
  const run = locomotionSpec("run", false);
  assert.equal(run.candidates[0], "run");
  assert.ok(run.timeScale > 1);

  const rainIdle = locomotionSpec("idle", true);
  assert.equal(rainIdle.candidates[0], "rain_shiver");
  assert.ok(rainIdle.candidates.includes("idle"));

  assert.equal(faceSpec("idle", false), null);
  assert.deepEqual(faceSpec("nervous", false)?.candidates, ["mood_nervous", "nervous"]);
  assert.equal(faceSpec("idle", true)?.candidates[0], "talk");

  const wave = emoteSpec("wave");
  assert.equal(wave.loop, false);
  assert.ok(wave.candidates.includes("wave"));
});

test("fitRigbyScale normalizes any artist skeleton height to Harbor plate height", () => {
  assert.equal(fitRigbyScale(704, 352), 0.5);
  assert.equal(fitRigbyScale(0, 352), 352 / 400);
  assert.deepEqual(rgbToUnitTint([255, 127.5, 0]), [1, 0.5, 0]);
});
