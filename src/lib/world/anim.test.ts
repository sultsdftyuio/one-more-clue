// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { animForEmote, EMOTE_DURATION_MS, emoteMotion, idleMotion, isBlinking, stairMotion, talkMotion, type EmoteAnim } from "./anim.ts";
import { hasPose } from "./sprites.ts";

const ALL_ANIMS: EmoteAnim[] = ["wave", "inspect", "sus", "point", "gasp", "idea", "coffee", "cheer"];

test("animForEmote maps every emote icon and remote label to its matching body choreography", () => {
  assert.equal(animForEmote("👋", "Hey!"), "wave");
  assert.equal(animForEmote("🔍", "Clue!"), "inspect");
  assert.equal(animForEmote("🤨", "Sus..."), "sus");
  assert.equal(animForEmote("👉", "Come here!"), "point");
  assert.equal(animForEmote("😱", "Wait what?!"), "gasp");
  assert.equal(animForEmote("💡", "Idea!"), "idea");
  assert.equal(animForEmote("☕", "Help!"), "coffee");
  assert.equal(animForEmote("🎉", "Nailed it!"), "cheer");
  assert.equal(animForEmote("📌", "Pinned!"), "cheer");
  assert.equal(animForEmote("❗", "Whoa!"), "gasp");
});

test("every emote choreography moves smoothly within safe bounds and ends cleanly at its duration", () => {
  for (const anim of ALL_ANIMS) {
    const dur = EMOTE_DURATION_MS[anim];
    assert.equal(emoteMotion(anim, -10, 1), null, `${anim} inactive before 0ms`);
    assert.equal(emoteMotion(anim, dur, 1), null, `${anim} ends cleanly at ${dur}ms`);
    let maxMove = 0;
    for (let t = 0; t < dur; t += 40) {
      const m = emoteMotion(anim, t, 1);
      assert.ok(m, `${anim} active at ${t}ms`);
      assert.ok(Number.isFinite(m.dx) && Number.isFinite(m.lift) && Number.isFinite(m.lean), `${anim} finite numbers`);
      assert.ok(m.scaleX > 0.75 && m.scaleX < 1.25 && m.scaleY > 0.75 && m.scaleY < 1.25, `${anim} scale stays tasteful`);
      assert.ok(m.lift >= 0 && m.lift <= 0.22, `${anim} lift stays grounded`);
      maxMove = Math.max(maxMove, Math.abs(m.dx), Math.abs(m.lift), Math.abs(m.lean));
    }
    assert.ok(maxMove >= 0.05, `${anim} produces unmistakable physical movement (got ${maxMove.toFixed(3)})`);
  }

  // Distinct signature moves:
  assert.equal(emoteMotion("sus", Math.round(EMOTE_DURATION_MS.sus * 0.48), 1)?.flip, true, "sus glances behind mid-emote");
  assert.ok((emoteMotion("point", Math.round(EMOTE_DURATION_MS.point * 0.26), 1)?.dx ?? 0) > 0.06, "point lunges forward");
  assert.ok((emoteMotion("point", Math.round(EMOTE_DURATION_MS.point * 0.26), -1)?.dx ?? 0) < -0.06, "point mirrors left");
  assert.ok((emoteMotion("gasp", Math.round(EMOTE_DURATION_MS.gasp * 0.21), 1)?.lift ?? 0) > 0.12, "gasp jumps high");
  // Cheer has TWO distinct hops!
  assert.ok((emoteMotion("cheer", Math.round(EMOTE_DURATION_MS.cheer * 0.22), 1)?.lift ?? 0) > 0.1, "cheer first jump");
  assert.ok((emoteMotion("cheer", Math.round(EMOTE_DURATION_MS.cheer * 0.7), 1)?.lift ?? 0) > 0.09, "cheer second jump");
});

test("idle, mood, rain shiver, blinking, talking, and stair animations are lively and distinct", () => {
  // Cracked slumps down while smug stands tall
  const cracked = idleMotion("marco", 1000, 0, "cracked", false);
  const smug = idleMotion("marco", 1000, 0, "smug", false);
  assert.ok(cracked.scaleY < smug.scaleY, "cracked slumps lower than smug");

  // Standing in rain adds a shiver burst around 2400ms into the rain cycle
  const dry = idleMotion("sam", 2420, 0, "idle", false);
  const wet = idleMotion("sam", 2420, 0, "idle", true);
  assert.notEqual(dry.scaleY, wet.scaleY, "outdoor rain causes a shiver huddle");

  // Natural blinking turns on briefly and off most of the time
  let blinkTicks = 0;
  for (let t = 0; t < 4000; t += 50) if (isBlinking(t, 0)) blinkTicks++;
  assert.ok(blinkTicks >= 2 && blinkTicks <= 12, `natural blink cadence (${blinkTicks} ticks in 4s)`);

  // Talking opens and closes mouth rhythmically
  let opens = 0;
  let closes = 0;
  for (let t = 0; t < 600; t += 25) {
    const tk = talkMotion(t, 0);
    if (tk.mouthOpen) opens++;
    else closes++;
  }
  assert.ok(opens > 0 && closes > 0, "talking alternates open and closed cadence");

  // Climbing up leans forward into stairs; descending leans slightly back
  const up = stairMotion(1, 200, 1);
  const down = stairMotion(-1, 200, 1);
  assert.ok(up.lean > 0 && down.lean < 0, "stairs up leans forward, down leans back");
});

test("hasPose detects exact drawn frames without falling back to idle", () => {
  assert.equal(hasPose("sam", "idle", "harbor"), true);
  assert.equal(hasPose("marco", "nervous", "harbor"), true);
  assert.equal(hasPose("sam", "nervous", "harbor"), false, "detectives don't falsely claim suspect mood frames");
  assert.equal(hasPose("sam", "wave", "harbor"), false, "future emote pose slot stays cleanly optional until drawn");
});
