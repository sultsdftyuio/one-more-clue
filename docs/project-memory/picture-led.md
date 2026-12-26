---
name: picture-led
description: "2026-11-17 the user approved making the game picture-led (same rules, clues shown not described); steps 1–3 merged for Case 001 (PRs #32–#34); map of the night + Cases 002–004 merged 2026-11-18 (PR #35)"
metadata:
  node_type: memory
  type: project
  originSessionId: ad7762c8-26fd-4316-8f2c-3f1dbb493dfd
  modified: 2026-11-17T17:01:19.829Z
---

2026-11-16 the user asked whether the game now leans on reading instead of visuals. Measured: ~2,000 words per case, and almost every proof was a text note (Cases 002–004: no picture is ever itself proof; photo-find notes stated the conclusion, e.g. "taken seven minutes earlier"). They then asked whether changing how the whole game plays would reach more people. My advice, which they accepted: keep the rules (roles, chapters, proof votes, confrontation) and change what clues are made of. They said "yes, start".

The plan, in order:
1. Photo finds lead with their close-up and a one-line caption; contradictions show both pieces side by side. **Built 2026-11-17, merged to main via PR #32 the same day.** Engine sends `crop` (find close-up) and `sides` (match pieces) in `VisibleEvidence`; cases opt in with `quotes` on crosscheck access (test checks quotes are verbatim). Only Case 001 is rewritten; other cases get the new layout but keep their old explaining notes until rewritten.
2. The checkpoint answer replays as a timeline instead of a paragraph. **Built 2026-11-17, merged to main via PR #33 the same day.** Cases opt in with `checkpoint.replay` (moments + `say`); the room records `proofs` (what each checkpoint was proved with); `solved[].replay` credits finders/desks and stamps the presented piece. Only Case 001 has replays.
3. Voices: suspects' answers, cracks, confrontation, chapter openings and confession, pre-recorded with the films' voice tools; subtitles stay. The user picks voices (I can't hear audio). **Built 2026-11-17 for Case 001, merged to main via PR #34 the same day**: 62 acted recordings, see [[voice-audition]]. Interview answers play only on the Interviewer's phone (also when Apart); whether everyone should hear them when Apart is still the user's call.
4. The Archivist's map of the night (floor plan + time slider, "says" vs "seen" positions; a clash is the existing cross-check underneath). **Built 2026-11-18 for Case 001 on branch `game/night-map`, committed as 20ffe95, not pushed when written**: `nightMap` on the case (rooms, things, sightings), `view.nightMap` for the Archivist only, a Wall | Map switch in their tool. Clashes only appear for cross-check pairs (5 of Case 001's 6 are about place); other overlaps show the surer place. The board's 8 pins limit what the map can show.
5. **Cases 002–004 brought level with Case 001, 2026-11-18** (the user said "do same for the other 3 cases" instead of a PR for the map): captions, quoted contradictions, replays for every chapter proof, acted voices (181 of 183 lines), and a map each. Case 004 gained a crosscheck (`insight-not-greta`) so Greta's two places is a tie-able lie. Map polish: things have their own icons (`things[].icon`), labels are measured on screen so tokens sit under them, red strings hang like the wall's (loose while open, tight once tied), and a finished map opens on its busiest minute. Tests pin each case's exact clashes. **Merged to main 2026-11-18 via PR #35 (merge a0a1c22, with the Case 001 map commit 20ffe95).** All four steps are now live for all four cases; what remains is the user listening to the 002–004 voices.

**Why:** the user wants visuals and scenes to carry the game, and asked about reach; a whole new game would trade audiences and cost the four cases.
**How to apply:** captions say what's in the shot, never what it means (docs/case-system.md has the rule). Show each step's look before moving on. Related: [[evidence-objects]], [[role-redesign]], [[keep-puzzles-easy]], [[cinematics]].
