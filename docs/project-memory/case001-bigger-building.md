---
name: case001-bigger-building
description: "The agreed plan for making Case 001's building about twice as big (new rooms, how to build them, first step is floor-plan mockups); not started as of 2026-11-27"
metadata:
  node_type: memory
  type: project
  originSessionId: 017ea8fb-4411-4be9-9aca-4a7c16b16b7a
  modified: 2026-11-27T15:33:32.303Z
---

The owner asked (2026-11-27) for Case 001's world to be "way bigger". Plan explained to them, not started yet:

- Today: 2 floors, 4 rooms (~4.2 m each) + outside. First floor: Lab 4, Corridor. Ground: Maker space, Lobby, Outside/North Gate (src/data/cases/case-001.building.ts, plate 3240×1700 px).
- Target: about twice as wide, ~8 rooms, every new room rooted in the case file (rule 4: no new clues/hints):
  - First floor: Prof. Squires's office (case file: spare key in his top desk drawer), Lab 4, Corridor, Staff kitchen (his flask; the Tea side game's kitchen already drawn in src/components/world/jobs/scenes.tsx).
  - Ground: Maker space, Lobby, Security office behind reception (Ozzy's screens; lobby CCTV spot could live here), Car park & North Gate (barrier, number-plate camera, parked cars; Rena drives out 9:21).
  - Spread side games and existing evidence spots over the new rooms; suspects stay where the "001 · Close-up" board puts them unless the owner says otherwise.
- Build steps: (1) draw two floor-plan options as picture mockups for the owner to pick (see [[design-directions-distinct]]), (2) paint rooms in art/world/world.py same style (+ occluders via art/world/front.py, pack via scripts/world-assets.py), (3) wire rooms/doors/stairs/spots/jobs in case-001.building.ts and case-001.world.ts, (4) add a run (hold Shift / double-tap the phone arrow; never click-to-move, see [[animation-overhaul]]), (5) tile the plate if it passes ~4096 px wide (phone texture limits), (6) test laptop + phone and check every spot against the case timeline.

**No empty rooms (owner, 2026-11-27: "make sure there's content that would not make the case empty").** Every new room needs things to do in EVERY chapter, not just later ones (spots only show once their evidence's chapter opens: badge-log, asset-register, dock-log are ch.1; visitor-sheet, guard-tour ch.2; cctv-lobby, anpr ch.3). Today the lobby is crowded (5 spots + 3 side jobs) while new rooms would be bare, so spread things out:
- Prof's office: the asset register (ch.1, says the spare key lives in his top drawer) could move here from Cabinet B; his desk and drawer to look at; Squires's favour if he's here.
- Staff kitchen: Tea for Squires (from the lobby flask) and the Coffee run (drinks machine from the lobby) → playable from ch.1.
- Security office: the screens for the lobby CCTV (ch.3) and the guard tour + visitor sheet (ch.2); needs a ch.1 thing too → a NEW side game here (e.g. watch the monitors, spot what moves).
- Car park & North Gate: the number-plate camera (ch.3); needs a ch.1 thing → a NEW side game (e.g. time the barrier), see [[minigames]].
- Every room: 2–3 look-at objects with a short, clearly-flavour reaction (no clue value, never misleading; see [[keep-puzzles-easy]]), plus sound and small animations.
Moving evidence spots and adding the two new side games need the owner's OK; show it on the floor-plan mockups (which room holds what, per chapter). Rule 4 still holds: no new clues.

**Step 1 done, 2026-11-27:** floor-plan mockups on a Design canvas https://claude.ai/artifact/Fnv16xh68gcgr6ZdixHaK8 (source in the session scratchpad). Option A "Long and low": 2 floors × 4 (first: office | Lab 4 | corridor | kitchen; ground: maker space twice as wide | lobby | security office), plate ≈5300 px so it needs 2 tiles. Option B "Tall and stepped": 3-storey main block (second: office | kitchen, stairs come up into the kitchen; first: Lab 4 | corridor; ground: maker | lobby) + a low security wing, ≈4000×2400, no tiling. I recommended B. Same contents in both, proposed: asset register → office (ch1); guard tour (ch2) + lobby CCTV footage (ch3) → security office; Tea + Coffee run → kitchen; 3 new side games (Pack the demo case in the office, Watch the monitors, Time the barrier); optional: Northgate email on his office screen (ch3), Dev's message at the attendant's booth (ch2). The desk drawer stays shut (the spare key must not become a clue). **Owner picked Option A (2026-11-27)** and added: the original rooms (Lab 4, corridor, lobby, maker) must be ~20% wider too. Planned cm layout (16 cm walls): office 8–388, Lab 4 404–912, corridor 928–1532, kitchen 1548–1928; ground maker 8–912, lobby 928–1532, security 1548–1928; outside ~1950–2850 → plate ≈5,800 px, cut into 2 tiles. They didn't object to the content moves shown on the mockup; I treated picking A as going ahead with them.

**DEPLOYED 2026-11-27:** commit b599ec8, merged into main as 1f25c05 and pushed (owner: "merge into main and push"); the Vercel production deploy is Ready, and the live world route answers 200. Not tried on a real phone.

**Built 2026-11-27 on branch `world/bigger-001`.** Differences from the plan above: the security office sits under Lab 4 (west of the lobby, door behind reception) and a covered entrance (outside, under the kitchen) fills the ground slot under the kitchen, so the lobby's glass door still leads straight out; the maker space is 20% wider, not twice. Final cm: office 8–516, Lab 4 532–1040, corridor 1056–1660, kitchen 1676–2076; maker 8–516, security 532–1040, lobby 1056–1660, outside 1682–3096. Old rooms drawn via `SHIFT` (608; maker 84; the lobby's entrance wall +100 more). Plate 6320×1700 in two tiles cut at x 1668 cm (3456 + 2864 px). Moves done: asset register → filing cabinet (office), guard tour → rounds clipboard and CCTV → screens (security), Northgate email → prof's desk screen (ch3, the optional one), Tea → kettle and Coffee run → coffee machine (kitchen). Dev's booth message NOT moved (still the desk). New games: pack-case ("Pack the case"), watch-monitors ("Night watch": ordinary alerts, because only the lobby camera exists in the case file, so the screens must not suggest other cameras), time-barrier. Whole-building view on an upright phone is now very small (390/6320 zoom).

**Why:** the owner felt the building is too small after playing; they want more world to explore.
**How to apply:** start with the floor-plan mockups, not painting; ask before pushing (pushing main deploys playonemoreclue.com).
