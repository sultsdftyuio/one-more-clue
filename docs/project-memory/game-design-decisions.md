---
name: game-design-decisions
description: "Sultan's chosen rules for the One More Clue multiplayer game (roles, abilities, chapters, votes, hints, modes)"
metadata:
  node_type: memory
  type: project
  originSessionId: 53771911-a4e0-43d6-933d-a0a0637357f3
  modified: 2026-10-31T10:23:38.348Z
---

Decided 2026-10-23 (branch game/engine). The first version (split evidence + "share all" + one final accusation) was judged "not fun at all"; it was redesigned the same day into:
- Chapters with a checkpoint question each (majority vote; wrong answers cost), ending in a final report: culprit + motive + 2 pinned proofs, scored out of 5 stars.
- Every role has an ability: search records, interview (shared question budget), inspect photo hotspots, cross-check two items for a contradiction. Abilities are designed to need each other.
- Shared board limited to 8 pins; desks are private.
- Majority (not unanimous) decides everything. Hints are voted, first one free, then they cost the "sharp" star; "give up" exists.
- Same room vs remote is a room setting; remote adds chat and voice chat (LiveKit, added 2026-10-24 at the user's request).
- Pricing (decided 2026-10-24): Case 001 free; each further case $4.99 for the host (friends play free); I suggested a 3-case bundle around $11.99. Cases 002-004 written; since 2026-10-24 hosting a paid case requires owning it (createGame checks caseAccess; buy flow + Season 1 bundle on /host).
- User wants "top notch" UI/UX and very unique, alive design throughout.
- 2026-10-29: each case gets its own signature mini-game (cooperative, split info, 2–4 min, one per case). Agreed plan: 001 The Interrogation (built 2026-10-29), 002 Mix the Tape (one fader per phone), 003 Rebuild the Pass (order the plates' journey), 004 The Search (lodge floor plan + "where is the Aurora?"). Build one at a time and playtest 001 before the rest. The user also raised a cinematic opening scene before play.

- 2026-10-31: every case ends in a confrontation (the user liked this direction), and clues are chained so finds open other players' next moves. Cases are capped at 4 players for now, because players 5 and 6 had one card and no ability.

- 2026-10-31 (same day, later): the design target is "we worked it out together, and we can prove it". Checkpoints are no longer multiple choice: the team presents one pinned piece by majority, the same move as the confrontation. Agreed next ideas, still unbuilt and meant for after the first real playtest: one story clock that every paid action spends (replacing the question budget and hunches), and a shared timeline owned by the Archivist.

**Why:** the user found reading-a-pile-of-documents boring; aha moments, cross-role hand-offs and real choices make it a game.
**How to apply:** new cases follow docs/case-system.md; validate fun with real players before building more machinery. Related: [[landing-page-direction]]
