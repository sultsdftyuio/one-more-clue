# Endless Harbor World, Spine Pipeline & Next Steps (2026-12-26)

Merged into `main` via **PR #42** (`a2c730c`). Verified with `npm test` (**198/198 passing**), `npx tsc --noEmit` (**0 errors**), `npm run build` (**28/28 routes**), and live browser playtests on `/world/harbor`.

## What Is Built & Working Now (`/world/harbor`)

- **4-Building Rainy Coastal Street:** One continuous walkable street (`Harbor FM 99.1 Radio`, `Halden Innovation`, `Harbor Bakery & Bistro`, `Black Cat Antiques`; 13 rooms/zones, 4 interior staircases, waist-height occluders) with a live `Demo 1 · Cohesive NITW` / `Demo 2 · Painted Cinema` switcher (`src/data/cases/harbor.building.ts`, `src/lib/world/plates.ts`, `src/components/world/HarborStreetPreview.tsx`).
- **Decoupled Spine-Ready `CharacterView` Adapter:**
  - Pure contract in `src/lib/world/characterView.ts` (`setLocomotion`, `setFacing`, `setMood`, `setTalking`, `setSelected`, `setInRain`, `setEquippedProp`, `playEmote`, `triggerHop`, `setFloorPosition`, `setRoomLight`, `setAlpha`, `getAnchor`, `bringToFront`, `update`, `destroy`).
  - Current placeholder renderer: `src/components/world/SpriteCharacterView.ts`.
  - Swapping in Spine 2D later only requires writing `SpineCharacterView implements CharacterView` (Track 0 locomotion, Track 1 face/blink/talk, Track 2 upper-body emotes, slots for props) and passing it via `WorldOptions.createCharacterView`.
- **Strict 10-Band Phaser 4 `Layer` Stack:**
  - `src/components/world/layers.ts`: `backdrop (10) → interiors (20) → ambience (30) → markers (35) → charactersBack (40) → occluders (50) → charactersFront (60) → ghosts (65) → facades (70) → fx (80)`.
  - Includes `FacadeRevealController` (`stepFacadeAlpha`) ready for cutaway exterior building shells that fade open when detectives enter rooms, and ready for per-layer Phaser 4 WebGL Filters once real art arrives.
- **Character-Agnostic Animation & Emote Foundation (`src/lib/world/anim.ts`):**
  - 8 choreographed emotes (`1`–`8`, `Q` ping) with real body movement (hops, double victory jump, crouch/inspect, lean-back + glance-behind `sus`, forward beckon lunge, recoil jump, eureka pop, coffee sip sway) + themed per-emote Phaser particles (`src/components/world/WorldEmotes.tsx`, `src/components/world/scene.ts`).
  - Living idle/mood animations (breathing, weight shifts, outdoor rain shiver, nervous jitter, cracked slump, smug sway, talking cadence, stair-climbing pitch, sprint-skid braking puffs, grounded floor ring/shadows) + `hasPose()` automatic hooks for future drawn poses.
  - Reactive neighborhood NPCs (flashing emotes near locals makes them emotionally & physically react back).
- **Endless Harbor Crime Simulator (`src/lib/world/harborMystery.ts`, `src/components/world/HarborMysteryUI.tsx`):**
  - Deterministic seeded nights (`generateHarborNight(nightNumber)`): fresh target building, missing object, and culprit from a different building every round.
  - 5 picture-led clues, Case Board, witness alibi statements, standalone live street-wide **Rewind Ghosts** (`store.rewindMap`) with pulsing `Alibi Clash!` badges, generous 2-step visual Confrontation, 10-second in-engine **"How They Did It"** replay, star rating + detective awards, and **1-click Next Night ▶**.
- **In-Engine Cinematics, Audio & Movement Polish:**
  - Zero-video Phaser cinematic director (`src/components/world/WorldCinematic.tsx`) dynamically adapting to tonight's crime building.
  - Web Audio foley & living soundscape (`sound.ts`, `ambience.ts`): wet/dry footsteps, indoor/outdoor rain lowpass mix, lightning-synced thunder, coastal foghorn, prop foley, per-character voice blips.
  - Movement & performance: 0 per-frame React re-renders while walking, GPU `translate3d` overlays, smooth velocity acceleration/braking (`WALK_CM_PER_S = 185`, `RUN_CM_PER_S = 355`), seamless hold-`W`/`S` stair climbing, and click-to-walk on the floor.

## Updates (2026-12-27 — \$0 Rigby2D 0.6.2 Pipeline, Blueprints & Art Brief)

- **Pivoted character animation from paid Spine Pro (\$389) → open-source Rigby2D 0.6.2 (MIT / Apache 2.0, \$0 forever):**
  - Vendored `src/lib/world/vendor/rigby2d-phaser-0.6.2.mjs` (162 KB, patched with RGB room-light tint support) + `.d.mts`.
  - Built `src/components/world/RigbyCharacterView.ts` + pure tested helpers `src/lib/world/rigbyView.ts` (`rigbyView.test.ts`), implementing `CharacterView` with Track 0 locomotion, Track 1 mood/talk, Track 2 emotes, skin/prop hooks, head-bone anchor tracking, and hybrid `createRigbyCharacterViewFactory()` (upgrade Harbor characters one by one!).
  - Verified live in Phaser 4.2.1 WebGL at `/world/rigby-test` (strictly dev-only via `notFound()` in prod; demo rig in `/public/dev/rigby-demo/` is gitignored).
  - Installed Rigby2D's official skill at `.agents/skills/rigby2d/`.
- **Locked *Night in the Woods* Vertical Slice Artist Brief & Pixel Blueprints:**
  - Style target: true *Night in the Woods* — crisp lineless flat shapes (no black outlines, no blurry AI airbrushing, no code-drawn shapes), peaceful muted palette, angular indie character proportions, stepped 12–15 fps Rigby2D posing, no drawn human hands.
  - Exported pixel-accurate tracing templates via `art/world/export_harbor_blueprint.py` → `docs/art-brief/harbor-whitebox-vertical-slice.png` (`2048×1800 px`, 1:1 plate pixels) & `docs/art-brief/harbor-whitebox-full-street.png`.
  - Repo brief: `docs/harbor-vertical-slice-brief.md` | Live Figma board: `https://www.figma.com/design/ga94oSwFgOO332OIs3ujMe/Untitled?node-id=4-11` | Live Notion brief: `https://app.notion.com/p/443a90a2aa7d8181b802ea2cd2591bf2?pvs=204`.

## Locked Strategic Direction (What Comes Next)

1. **Art Source (with \$0 budget):** Drop real layered hand-drawn art (from Figma/Inkscape/Krita, a curated itch.io layered pack, or a rev-share/portfolio partner artist using the Figma/Notion brief + Whitebox Blueprint PNGs) into Rigby2D (`autorig` + stepped 12–15 fps keys + `retarget_animation`) and drop `.skel` + `.atlas` straight into `/world/harbor` via `createRigbyCharacterViewFactory`.
2. **Wait Until Vertical Slice Art Is Locked:**
   - Don't over-tune final shaders/lighting, exact prop click hitboxes, or final HUD styling until real Vertical Slice art exists.
3. **Gameplay Expansions Ready Whenever Wanted:**
   - Wire Endless Harbor into 2–4 player co-op multiplayer rooms (and/or toggleable AI teammate bots for solo testing).
   - Add live Mid-Night Neighborhood Twists (Harbor Blackout, Radio Signal Drop) + *Night in the Woods*-style animated comic dialogue bubbles (shaky nervous text, bouncy excited text).
