---
name: infrastructure-capacity
description: 2026-11-07 capacity check for 100 games/day — all services on free plans; LiveKit now connects only in voice
metadata:
  node_type: memory
  type: project
  originSessionId: 97c80b14-3ff6-4018-9401-eed401e54350
  modified: 2026-11-07T10:32:21.216Z
---

2026-11-07: everything runs on free plans: Vercel Hobby (logs kept ~30 min, no commercial use), Upstash Redis free (500K commands/month), LiveKit Build (5,000 participant-min/month), Supabase free. At 100 games a day (Case 001 is 15–25 min, 4 players) Redis runs out on day one, LiveKit within a day, Vercel within about a week. Suggested upgrades: Vercel Pro $20 (needed anyway to sell cases), an Upstash fixed plan $10–20 (unlimited commands), and LiveKit Ship $50 only if lots of Apart voice.

Same day, at the user's request: phones connect to LiveKit only while their player is in voice (they used to connect for the whole game just for instant updates); everyone else polls every 2 s. Checked against LiveKit's own participant list. Live in production since 2026-11-07 (PR #14).

Also 2026-11-07 (PR #15): fonts are self-hosted in `src/assets/fonts` via `next/font/local`, because `next/font/google` randomly crashed Vercel builds ("Cannot read properties of null (reading '1')"). Don't switch back to next/font/google. main has no required checks, so `gh pr merge --auto` merges immediately without waiting for Vercel.

**Why:** the user asked whether the setup could handle 100 games a day.
**How to apply:** before launch pushes or traffic, remind them of the upgrades; real two-phone voice is still untested ([[playtest-status]]).
