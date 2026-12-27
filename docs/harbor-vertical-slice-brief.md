# One More Clue — Vertical Slice Art Direction & Artist Brief

**Status:** Style locked (*Night in the Woods* flat graphic 2D + Spine 2D animation)  
**Target Game:** *One More Clue* ([playonemoreclue.com](https://playonemoreclue.com)) — 2–4 player cooperative browser mystery (Phaser 4 WebGL + Spine 2D)  
**Vertical Slice Scope:** **1 street slice** (Harbor Pier) + **1 cutaway building** (Harbor Bakery & Bistro) + **2 Spine 2D characters** (**Sam** the Cat Detective & **Marco** the Bear Baker)

---

## 1. Visual Target — *Night in the Woods* Rules (No AI Mockups)

Instead of AI concept art, drop **2–3 real *Night in the Woods* screenshots** into the Reference Slots on the Figma board / Notion page:
1. **Street & Sky Mood Slot** — calm twilight sky, layered flat hills/water, gentle rain/lamps.
2. **Interior Room Mood Slot** — uncluttered cutaway room, warm peaceful color blocking, strong visual breathing room.
3. **Character Silhouette & Face Slot** — quirky angular indie proportions, huge expressive eyes, clean animated limbs.

### The 5 Visual Rules Every Asset Must Follow
1. **Crisp lineless flat shapes (zero black outlines):** Shapes are defined cleanly by color & silhouette — like sharp paper cutouts or modern 2D vector-gouache animation. **No blurry airbrush shading, no noisy brick-by-brick realism, no gritty grunge.** Subtle uniform matte paper grain is welcome.
2. **Peaceful to the eye (calm muted palette):** Restful twilight blues/slates outside paired with gentle muted warm cream, toasted clay, and soft amber inside. **Avoid harsh neon oranges, heavy pitch-black shadows, or cluttered floors** — players spend 20–40 minutes scanning rooms for clues.
3. **Animated indie character craft (NOT generic children's-book clip art):** Characters have confident, quirky, slightly angular *Night in the Woods* proportions — huge expressive eyes that carry the comedy and tension, iconic simple outfits, clean tapered limbs, and strong readability even when zoomed out.
4. **Strict flat 2D orthographic cutaway:** Straight-on front elevation only — **no angled 3/4 exterior side walls** — so all 4 buildings tile seamlessly side-by-side along one continuous walkable street.
5. **Strict "No Drawn Human Hands" Rule:** All characters are stylized animals with simple smooth rounded paws, mittens, or wings (zero drawn fingers or human hands). Clue popups show the object alone, never held by a hand.

---

## 2. Exact Pixel Blueprints (Paint Directly Over Layer 0)

Generated directly from our live Phaser 4 world coordinates (`src/data/cases/harbor.building.ts`, `src/lib/world/plates.ts`, `src/lib/world/geometry.ts`, scale = **`2 px/cm`**). Re-run anytime with `python art/world/export_harbor_blueprint.py`.

- **Vertical Slice 1:1 Plate Blueprint (`2048 × 1800 px`):** [harbor-whitebox-vertical-slice.png](art-brief/harbor-whitebox-vertical-slice.png)  
  *Drop this directly as Layer 0 in Illustrator / Photoshop / Procreate and draw straight over the exact room boxes, walk lines, stairs, and counter occluders.*
- **Full 4-Building Street Overview (`3200 × 900 px`, 50% of `6400 × 1800 px`):** [harbor-whitebox-full-street.png](art-brief/harbor-whitebox-full-street.png)  
  *Shows how the Vertical Slice connects to Harbor FM 99.1, Halden Lab, and Black Cat Antiques once we scale up.*

### Key Vertical Slice Coordinates (`2 px/cm`)
- **Harbor Pier (outdoor):** `892 × 520 px` (`x = 1564..2010 cm`, `z = 0..260 cm`)
- **Harbor Bakery (ground floor):** `952 × 512 px` (`x = 2010..2486 cm`, `z = 0..256 cm`)
- **Floor Beam / Sign Strip ("HARBOR BAKERY & BISTRO"):** `952 × 44 px` (`z = 256..278 cm`)
- **Bistro Loft (upstairs):** `952 × 484 px` (`x = 2010..2486 cm`, `z = 278..520 cm`)
- **Character Walk Lines (feet contact):** Ground `z = 6 cm` (`y = 1524 px`), Upstairs `z = 284 cm` (`y = 968 px`)
- **Foreground Occluder #1 — Bakery Counter:** `436 × 156 px` (`x = 2174..2392 cm`, `z = 2..80 cm`)
- **Foreground Occluder #2 — Pier Streetlamp:** `180 × 608 px` (`x = 1815..1905 cm`, `z = -24..280 cm`)
- **Staircase Path:** Vertical rise on right side of Bakery (`x = 2424 cm`, `z = 6 → 284 cm`)

---

## 3. Environment Layer Deliverables (Phaser 4 10-Band Stack)

Deliver transparent PNG/WebP files aligned to the `2048 × 1800 px` Vertical Slice canvas:

| File | Phaser Layer (Depth) | Contents | Notes |
| :--- | :--- | :--- | :--- |
| `01_sky_backdrop.webp` | `backdrop` (10) | Twilight sky, flat layered clouds, calm bay, distant hills & lighthouse | Seamless horizontally for slow parallax |
| `02_building_interior.webp` | `interiors` (20) | Pier deck/cobbles, brick bread oven, bakery walls, shelves, stairs, upstairs bistro loft, sign beam | Keep floor zone calm so clues pop |
| `03_occluder_counter.webp` | `occluders` (50) | Bakery pastry counter front (`436 × 156 px`) | Marco stands behind (`depth 40`); detectives walk in front (`depth 60`) |
| `04_occluder_lamp.webp` | `occluders` (50) | Pier streetlamp post (`180 × 608 px`) | Characters walk cleanly behind the pole |
| `05_facade_exterior.webp` *(optional)* | `facades` (70) | Closed front exterior shell of Harbor Bakery | Fades open (`alpha → 0`) when a detective enters |
| `06_clue_objects.webp` | `markers` / `fx` | 3 picture-led clue props: *Flour-Dusted Boot Print*, *Golden Sourdough Tin*, *Brass Compass* | Standalone icons on transparent background, no hands |

> **Important:** Do **not** bake falling rain streaks, heavy bloom, or screen vignette into the artwork. Phaser 4 renders live animated rain, room light tints, and WebGL filters at runtime.

---

## 4. Character Deliverables — 2 Spine 2D Rigs (`spine-phaser-v4`)

Export format: **Spine 4.2** binary `.skel` + premultiplied alpha **WebP atlas** (`512×512` or `1024×1024`), feet anchored at `(0, 0)` bottom-center.

### 2 Reusable Body Archetypes
1. **Skeleton A — Nimble / Medium Archetype → Sam (Midnight Cat Detective)**
   - **Standing size on plate:** `~320 px` body inside `352 px` reference height (`220 × 0.8 × 2`).
   - **Look:** Sleek midnight-black cat, big expressive *Night in the Woods*-style eyes, crisp triangular ears, expressive tail, clean mustard/ochre raincoat. Smooth rounded paws only.
   - **Scales to:** Mei (Red Fox), Ali (Coastal Otter), Jo (Harbor Raccoon), Nora (Raven DJ), Clara (Fawn Engineer) via swapped head/tail/outfit attachments.
2. **Skeleton B — Broad / Sturdy Archetype → Marco (Brown Bear Baker)**
   - **Standing size on plate:** `~345 px` body inside `377 px` reference height (`235.5 × 0.8 × 2`).
   - **Look:** Friendly broad brown bear, clean puffy white chef hat, flour-dusted cream apron, bright red neckerchief (his picture-led clue color tell). Smooth rounded paws only.
   - **Scales to:** Arthur (Barn Owl) and future stout Harbor locals.

### Animation Style & Track Map (Plugs Straight Into `CharacterView`)
- **Motion Feel:** Snappy, **stepped 12–15 fps** *Night in the Woods*-style posing with crisp anticipation and hold frames — **never floaty 60 fps rubber-hose tweening**.
- **Track 0 — Body / Locomotion (looping):**
  - `idle` (calm breathing + character beat: Sam ear flick / Marco warm belly sigh)
  - `walk` (snappy 6–8 key-pose stepped stride)
  - `run` (leaning detective hustle)
  - `stairs_up` / `stairs_down`
  - `rain_shiver` (brief coat huddle outside)
- **Track 1 — Face & Mood (layered via swapped face/eye/mouth slots):**
  - `blink` (quick eye close)
  - `talk` (2-step mouth chatter synced to voice blips)
  - 5 Moods: `mood_idle`, `mood_nervous` (sweat drop, darting eyes), `mood_smug`, `mood_shocked` (wide eyes), `mood_cracked` (slumped)
- **Track 2 — Upper-Body Emotes (one-shot, 1.0–1.4 s):**
  - Vertical Slice priority 4: `wave`, `inspect`, `sus`, `cheer`
  - Full production adds: `point`, `gasp`, `idea`, `coffee`
- **Swap Slots:** `prop_paw` (`none`, `magnifying_glass`, `mug`, `umbrella`), `head_acc` (`none`, `detective_hat`, `chef_hat`).

---

## 5. Vertical Slice Sign-Off Gate (Before Full Production)

We greenlight the other 3 buildings (Harbor FM, Halden Lab, Black Cat Antiques) and remaining 6–10 characters only after the Vertical Slice passes 4 live checks inside `/world/harbor`:
1. **Eye-Peace & Cohesion:** Sam, Marco, Harbor Pier, and Harbor Bakery feel 100% like one calm, cohesive *Night in the Woods*-grade animated world at both zoomed-out street view and close-up view.
2. **Layer & Occluder Fit:** Marco stands cleanly behind `03_occluder_counter.webp`; Sam walks smoothly in front of the counter and behind `04_occluder_lamp.webp` on the exact walk lines.
3. **Spine Runtime Check:** `SpineCharacterView` blends Track 0 walk + Track 1 blink/talk/mood + Track 2 emotes smoothly at 60 fps with stepped 12–15 fps character posing and zero edge fringes.
4. **1-Second Clue Read:** A glowing clue object on the bakery floor or pier stands out in under 1 second without eye strain.
