---
name: role-redesign
description: "2026-11-05: the user approved turning each core role's phone into its own tool (camera, interrogation room, evidence wall, hacked computer), at top quality"
metadata:
  node_type: memory
  type: project
  originSessionId: f3eebd8d-00eb-4363-a723-44f70abd0304
  modified: 2026-11-06T14:41:48.139Z
---

2026-11-05, after the Tech fix (PR #10), the user asked to make every role better and to "go up and beyond, fun is all that matters", then approved this direction: "what you suggested is great, but everything needs to be done in top quality". Each role's phone becomes a different object:

- **Photographer: a camera.** Viewfinder over the painted scenes (360° rooms panned by tilting the phone, pinch zoom, hold still to focus), 6 exposures a chapter, a lens kit that grows (macro, UV shows what was wiped, infrared shows heat), shake the phone to develop an instant photo, "photo of the night" at the reveal. Reads suspects' tells live during interviews.
- **Interviewer: an interrogation room.** Lamp-lit table, voiced animated suspect, questions as cards in hand, played friendly / press / bluff, a visible composure meter (sweat, glances, rattling cup, no drawn hands), pushing too hard makes them lawyer up, a teammate can step in as good cop, the tape transcribes itself and glows on contradictions, a voiced "crack" cut-scene on every phone.
- **Archivist: the evidence wall.** Full-screen corkboard, red string with physics that snaps taut on a real contradiction (limited string a chapter), a map of the night (floor plan + time slider moving everyone to where they claim to be), the summation at each checkpoint (a 2–3 piece chain flown through and voted on), the wall becomes the case file at the end.
- **Tech: a hacked computer.** A themed OS per case with apps (mail, phone records, plates, doors, CCTV); hacks that need teammates (passwords from others' clues, pattern lock from the Photographer's smudge, footage scrub + Enhance for the Photographer, phone trace while the Interviewer keeps a suspect talking, audio cleanup of the Archivist's tape); an intrusion meter; ACCESS GRANTED on every phone; send your screen to everyone; tap a word in evidence to search it.
- **All roles:** a role-reveal ceremony, earned titles at the end ("Sharpest Eye", "The Closer"…).

This supersedes the earlier postponement of the Archivist's shared timeline ([[evidence-objects]]). Players 5 and 6 are parked: [[extra-roles-later]].

Decided later the same day: build the foundation for every role first (one main action, a few easy side actions, a short tutorial each), then layer the deeper extras across the cases. One shared story clock is the only cost (every miss spends minutes of the night; it replaces the question budget and the Archivist's hunches). All four roles ship together in one PR. Synthesized voice sounds now, recorded voices later. Approved plan: `C:\Users\sulta\.claude\plans\hashed-skipping-wirth.md`; work is on branch `game/roles` (cut from `game/engine`, after PR #10). Order: clock and station shell, Photographer, Interviewer, Archivist, Tech, practice case and docs. The user sees each role before the next starts. Still open: whether the planned case mini-games ([[game-design-decisions]]: Mix the Tape, Rebuild the Pass, The Search) merge into the later layers.

**Status 2026-11-06:** the foundation is built for all four tools: camera (shoot, torch, scrub, shake to develop, HD paintings), interrogation room (ask, Show them → cracks written into every case), evidence wall (tie strings with rope physics, shared arrange), computer (search, Tap words, one locked file per case: S-42, 0451, Table 9, MASTER-1, Route 50). Docs updated. Merged to main and live in production 2026-11-06 (PR #11). Not yet checked on a real phone: the wall's string motion and shake-to-develop. Still to come: the deeper per-case layers (lenses, bluffing, map of the night, per-case OS looks, recorded voices, role-reveal ceremony, end titles).

**Why:** the user wants every role to be fun on its own and refuses anything below top quality; they also asked whether this makes the game heavy, both on phones and to learn.
**How to apply:** build one role at a time as a finished, polished slice on Case 001 (engine and tests first, every state designed, sound, slow-phone check), show the look before moving on, and keep each tool learnable in about 10 seconds. Related: [[playtest-status]].
