// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { case001 } from "../../data/cases/case-001.ts";
import { earnedTitlesFor, pressReviewFor } from "./credits.ts";
import type { VisibleEvidence } from "./engine.ts";

const stubEvidence = (id: string, source: VisibleEvidence["source"], foundBy: string): VisibleEvidence => ({
  id,
  role: "tech",
  chapter: 1,
  title: id,
  body: { type: "finding", text: id },
  mine: true,
  pinned: false,
  source,
  foundBy,
});

test("earnedTitlesFor gives every player on the team a distinct, celebratory title from their moves", () => {
  const credits = earnedTitlesFor({
    case: case001,
    players: [
      { id: "p1", name: "Sam", roles: ["archivist"] },
      { id: "p2", name: "Mei", roles: ["photographer"] },
      { id: "p3", name: "Ali", roles: ["interviewer"] },
      { id: "p4", name: "Jo", roles: ["tech"] },
    ],
    evidence: [
      stubEvidence("insight-dock", "crosscheck", "p1"),
      stubEvidence("detail-halo", "inspect", "p2"),
      stubEvidence("detail-rena", "inspect", "p2"),
      stubEvidence("crack-ozzy", "press", "p3"),
      stubEvidence("dock-log", "search", "p4"),
    ],
    pins: [{ by: "p4" }],
    chain: [{ by: "p4", source: "search" }],
  });

  assert.equal(credits.length, 4);
  assert.equal(new Set(credits.map((c) => c.title)).size, 4, "no two players get the same title");
  assert.equal(credits.find((c) => c.playerId === "p1")?.title, "Keeper of the Red String");
  assert.equal(credits.find((c) => c.playerId === "p2")?.title, "Eagle-Eyed Lens");
  assert.equal(credits.find((c) => c.playerId === "p3")?.title, "Story Breaker");
  assert.equal(credits.find((c) => c.playerId === "p4")?.title, "Master of the Terminal");
});

test("earnedTitlesFor falls back gracefully without duplicate titles even when nobody found anything", () => {
  const credits = earnedTitlesFor({
    case: case001,
    players: [
      { id: "p1", name: "Sam", roles: ["tech", "photographer"] },
      { id: "p2", name: "Mei", roles: ["interviewer", "archivist"] },
    ],
    evidence: [],
    pins: [],
    chain: [],
  });
  assert.equal(new Set(credits.map((c) => c.title)).size, 2);
});

test("pressReviewFor writes a fitting newspaper headline and verdict for each ending", () => {
  const solved = pressReviewFor(
    { kind: "solved", at: 1000, score: { stars: 5, culprit: true, motive: true, evidence: true, sharp: true } },
    "Rena Voss",
  );
  assert.ok(solved.headline.includes("RENA VOSS"));
  assert.equal(solved.stamp, "Case closed");

  const wrong = pressReviewFor(
    { kind: "wrong", at: 1000, score: { stars: 0, culprit: false, motive: false, evidence: false, sharp: false } },
    "Rena Voss",
    "Ozzy Reyes",
  );
  assert.ok(wrong.dek.includes("Ozzy Reyes"));
  assert.equal(wrong.stamp, "Wrong suspect");
});
