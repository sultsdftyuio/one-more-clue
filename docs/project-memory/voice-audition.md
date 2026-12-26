---
name: voice-audition
description: "In-progress work to replace Kokoro voices in all four films: the Kaggle audition job, how to collect it, and what comes after"
metadata:
  node_type: memory
  type: project
  originSessionId: 31070fa3-cb54-4c9b-9a35-c4f9923cd21e
  modified: 2026-10-30T19:49:33.061Z
---

2026-10-30: the user said voice lines are the weakest part of all four films (the sound itself is fine) and asked for Kaggle's GPU; this PC has no usable GPU.

Final casting (2026-10-31): the user picked Narrator Kokoro, Dame Agatha Qwen, Sir Reginald Qwen, Celeste Chatterbox restrained by ear, then told Claude to choose the rest: Ozzy Qwen, Priya Chatterbox, Vince Chatterbox (all three lines), Tess Chatterbox, Amelie Qwen. Greta and the crowd stay Kokoro. Takes live in `art/takes` and are in git; a line uses one with a voice like `chatterbox:celeste`, and its speed field tightens the take without changing pitch. To make more, use `../one-more-clue-videos/omc_cinema/voice_lab.py` (Kaggle kernel `sultanalshaabi/omc-voice-lab`). One-word lines come out garbled in Chatterbox, so read them inside a longer phrase and cut the word out. Qwen makes a new voice each time, so it only suits one-line parts.

**Why:** the game is paid, so licences must allow commercial use. Chatterbox is MIT and adds an inaudible watermark, and keeps the British cast by copying a 10-second Kokoro reference clip. Qwen3-TTS is Apache, but its English voices are listed as American. Fish Speech is non-commercial, so avoid it. ElevenLabs is the fallback: its skills are installed but need the user's `ELEVENLABS_API_KEY` and a paid plan for commercial use.
**How to apply:** cast new characters by ear with the voice lab, and refit films afterwards because new takes run longer than Kokoro's. Related: [[cinematics]], [[playtest-status]], [[skills-library]]

**Game voices (step 3 of [[picture-led]], 2026-11-17).** Every spoken line of a case (interview answers, cracks, confrontation, chapter-opening lines, confession, shrugs; 64 for Case 001) gets a recording via `art/voices.py` (kernel `sultanalshaabi/omc-game-voices`), filed as `public/voices/<case>/<key>.mp3` and listed in `src/lib/voice-lines.ts`. The user heard a 3-voices-per-character casting video, called it "BAD", chose Voice 1 for everyone (Priya af_heart as in the film, Ozzy cloned from the film's Qwen take, Squires bm_fable, Rena bf_alice) and asked for far more emotion. So lines are acted: each character first reads an in-character speech that becomes their reference, every line has a mood (exaggeration/cfg), and the best of 2–4 seeds is kept by Whisper match + pitch movement. The narrator stays Kokoro bm_george. Lessons: Kaggle refuses scripts much over 1 MB (pack refs as Opus 32k); a job can sit RUNNING for ~50 min though it only runs ~10; clock times must be spoken as words ("9:17" came out as "9007"). Cases 002–004 (2026-11-18): one job did all three (166 lines, ~45 min); Whisper's low scores were mostly false alarms (it writes "12" for "Twelve", "Outback", "Tess" as "test"), so read the heard text before dropping anything. Real failures: capitals were spelled out ("poison ME" → "em ee", now `speakable()` lowercases emphasis), and one-word "And?" is a coin flip (two dropped; they fall back to blips). The judge's report is `art/out/voices/lab/takes/report.json`; to swap a take, copy its `-sN.wav` over `<case>-<key>.wav` and rerun `keep`.
