---
name: character-design
description: 2026-11-06 each case suspect got their own drawn character (16) with five moods; films and painted photos still show the old house four
metadata:
  node_type: memory
  type: project
  originSessionId: f3eebd8d-00eb-4363-a723-44f70abd0304
  modified: 2026-11-06T16:16:09.384Z
---

2026-11-06 the user agreed the characters needed improving (the 16 case suspects were the 4 house shapes hue-rotated, so e.g. four women wore the rectangle's moustache) and said: "first do the changes for the design improvements, we will [do] the film things later".

Built (PR #13, branch `art/cast`): a Skia character kit in `art/omc_art/cast/` (base.py + one file per case), rendered by `python art/cast.py` (parallel, plus `out/cast/sheet-<case>.png` review sheets), synced by `npm run art:cast` into `src/assets/art/cast/` and generated `src/lib/cast-art.ts`. Case suspects carry `look: "c00N-name"`; `SuspectPortrait` takes `mood` (idle, nervous, smug, shocked, cracked). The practice case keeps the house four (they fit it).

Still to do later: re-render the opening films and painted evidence photos with the new characters ([[cinematics]]); the landing posters still use the house four. Weaker drawings to polish if asked: Lily's hair (tent-like), Sir Reginald's mutton chops, Gus's beard reads two-tone.

**Why:** the drawings contradicted the characters, and the interrogation room needed more than calm/shocked faces.
**How to apply:** new case suspects get their own Character in the kit, never a recolour; keep the house style (shapes, thick ink outline, no drawn hands, see [[film-no-hands]]).
