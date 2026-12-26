// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayKey, isFunnelEvent, normalizeCaseId, normalizeSource, sourceFromReferrer } from "./normalize.ts";

test("isFunnelEvent accepts only known funnel event names", () => {
  assert.equal(isFunnelEvent("visit"), true);
  assert.equal(isFunnelEvent("room_created"), true);
  assert.equal(isFunnelEvent("case_finished"), true);
  assert.equal(isFunnelEvent("share_clicked"), true);
  assert.equal(isFunnelEvent("made_up_event"), false);
  assert.equal(isFunnelEvent(123), false);
});

test("normalizeSource cleans ?ref= tags and falls back to direct", () => {
  assert.equal(normalizeSource("TikTok"), "tiktok");
  assert.equal(normalizeSource("  reddit/webgames! "), "reddit-webgames");
  assert.equal(normalizeSource(""), "direct");
  assert.equal(normalizeSource(null), "direct");
  assert.equal(normalizeSource("a".repeat(50)).length, 32);
});

test("sourceFromReferrer maps known platforms and ignores same-site navigation", () => {
  assert.equal(sourceFromReferrer("https://old.reddit.com/r/WebGames/", "www.playonemoreclue.com"), "reddit");
  assert.equal(sourceFromReferrer("https://l.instagram.com/?u=...", "www.playonemoreclue.com"), "instagram");
  assert.equal(sourceFromReferrer("https://t.co/abc123", "www.playonemoreclue.com"), "x");
  assert.equal(sourceFromReferrer("https://www.google.ae/search?q=mystery", "www.playonemoreclue.com"), "google");
  assert.equal(sourceFromReferrer("https://www.playonemoreclue.com/host", "www.playonemoreclue.com"), "direct");
  assert.equal(sourceFromReferrer("", "www.playonemoreclue.com"), "direct");
});

test("normalizeCaseId and dayKey produce clean Redis keys", () => {
  assert.equal(normalizeCaseId("case-001"), "case-001");
  assert.equal(normalizeCaseId("CASE-002!"), "case-002");
  assert.equal(normalizeCaseId(""), null);
  assert.equal(dayKey(new Date("2026-12-20T07:45:00Z")), "2026-12-20");
});
