---
name: cinematics
description: "How case opening films are made (Python, not SVG) and the user's bar for them"
metadata:
  node_type: memory
  type: project
  originSessionId: 31070fa3-cb54-4c9b-9a35-c4f9923cd21e
  modified: 2026-11-11T13:57:10.745Z
---

2026-10-29: the user wants each case to open with a top-tier cinematic with a narrator voice instead of text cards ("text cards are very bad for a start"). They said explicitly: render the cinematics in Python for quality, not SVG; show a 3-second preview video before building full scenes; make them hooky. Built `../one-more-clue-videos/omc_cinema/` (Skia frames in 2.5D depth layers with parallax and depth of field, numpy film look, numpy-synthesised score, Kokoro narrator in `art/.venv-voice`, ffmpeg). Films are vertical 1080x1920 because players watch on phones. The game plays them via `cinematic: { video }` on a case (`src/components/game/story/Cinematic.tsx`); without one it falls back to the story beats.

Compute (decided 2026-10-30): render on the user's own PC (12 cores, 34 GB). Azure for Students is skipped for now; Kaggle is the free option, with its GPU used only when a job actually needs one (the renderer is CPU-only). Tested 2026-10-30: the user's account (`sultanalshaabi`) is already logged in on this PC; the CLI is in `art/.venv-kaggle` (git-ignored). A private test job confirmed 4 cores, 33.7 GB RAM, a Tesla T4 GPU, internet, ffmpeg, and that skia-python installs. Jobs are pushed with `kaggle kernels push`.

Status 2026-10-30: all four cases have films: 001 (cuts, narrator), 002 (one continuous take, no narrator), 003 (a speeding-up montage told by the critic's review), 004 (a countdown, ten pictures on a metronome, then black with sound only and Lily's phone still recording; hidden clue: a tap beside every other footstep). The user wants varied shots inside each film, a different structure per case, and about 20 seconds; these run 22 to 26.

Check the film against the case's timeline before planning shots. Case 004's plan had to change for it: no falling snow (it stopped at 11:30), one sparkler instead of a roomful (lit sparklers would mean no blackout), and Otto only at 23:58 (by "ten" he has left the room). Otto never appears in the count and isn't missed because most numbers are objects, and the cane is never shown, so the tap only pays off later in the case.

For crowds, `voice.record()` records many lines in one model load (97 lines in 2.5 minutes, versus 40 seconds each one at a time). The master compressor flattens loud-to-quiet drops, so measure each section's level; Case 004 needed a gain drop after mastering for the blackout to land.

Quality bar (2026-10-30): the user asked for more detail after the first Case 003 cut. Flat shapes aren't enough: use real materials (`../one-more-clue-videos/omc_cinema/textures.py`), real food and places, an establishing shot, and story detail on screen. Watch for accidental faces and eyes in round shapes. Cases 001, 002 and 003 are all at this level as of 2026-10-30; hold Case 004 to it. See [[film-no-hands]].

Workflow: `stills` (risky-moment sheet, ~15s), `draft` (~1 min), then the 720p render (~3-4 min). Never show a checkpoint's answer: 002's film could not show the fader. Ask the app to keep the PC awake for long renders (it slept through one on 2026-10-30). Windows doesn't update a file's size while it's being written, so check processes, not file size. Claude can't hear the audio; only levels are measured, so the user judges voices.

2026-11-11: the user asked for (1) an intro that works on screens bigger than phones and (2) a better narrator, "it's quiet now". Measured: the film's overall loudness was normal (-14.9 LUFS), but the narrator sat only 0–2 dB above the music, rain and effects. Fixed in `omc_cinema/sound.py`: speech goes on its own bus with `mix.voice(...)` (not `mix.add`), and `master()` dips everything else 12 dB under each line (lows a third as much) and adds presence; the voice is now 7–13 dB clear in the speech band. `python -m omc_cinema.case001_film sound` rebuilds only the soundtrack and re-attaches it to existing renders (seconds, no frame render). Only Case 001 uses `mix.voice` so far; 002–004 still mix speech with `mix.add`.

Wide cut (same day): `film.py` now has two frames. Tall is unchanged (checked pixel-identical). `set_frame("wide")` makes a 1920x1080 frame that looks at the tall sheet through `window(c, x, y, height)` per shot; `overlay()` lays captions and corner tags on the frame; `full()` is the whole-frame rect for flashes; `wide()` guards extra set dressing. Case 001 has a wide cut (`WINDOWS` in `case001_film.py`; run with `wide` first: `wide stills`, `wide draft`, `wide master`), same timings and soundtrack as the tall one. The game plays it on any screen wider than tall via `cinematic.wide` on the case and `Cinematic.tsx` (swaps cut and keeps the time if a phone is turned). Cases 002–004 have no wide cut yet. A local 1080p wide render took about 25 minutes (slow first batch, then ~1 s a frame); `cloud.py` doesn't know about wide yet.

**Why:** the first impression decides whether a group gets excited; the user judged the old text-card opening as weak.
**How to apply:** show stills or a short preview before long renders; keep the culprit's identity hidden in openings (silhouettes only); next is the full Case 001 film once the preview is approved, then the other cases. Related: [[game-design-decisions]], [[playtest-status]]
