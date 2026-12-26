# One More Clue — context for Gemini / Antigravity

This is a full copy of the One More Clue project, moved over from Claude Code on 2026-11-29. Read this file first, then `README.md`.

## What it is

A cooperative browser mystery game for 2–4 friends, plus its landing page. Live at **playonemoreclue.com** (onemoreclue.com belongs to someone else). Hosted on Vercel; GitHub repo `sultsdftyuio/one-more-clue`, branch `main` (every push to `main` redeploys production, so be careful).

Stack: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Phaser 4 (the "world" game: walking through the building), three.js, Zustand. Supabase for accounts, Upstash Redis for rooms, LiveKit for voice only, Dodo Payments for paid cases. All on free plans.

## First-time setup in this folder

`node_modules` and the `.next` build cache were left out of the copy (they are huge and rebuild themselves). Run:

```
npm install
npm run dev      # http://localhost:3000 (first compile is slow: 30–175 s per route)
npm test         # game engine and case tests
```

`.env.local` holds the **real** keys (Supabase, Redis, LiveKit, Dodo, ElevenLabs...). Never commit it or paste it anywhere. `.env.example` explains every variable.

## Where things are

- `src/data/cases/` — each case is a data file (Cases 001–004 + practice). How to write one: `docs/case-system.md`.
- `src/lib/game/engine.ts` — the rules as pure functions; the server is the referee and each player only gets their own view.
- `src/components/world/`, `src/lib/world/` — the Phaser world game (Case 001's building: 7 rooms + entrance).
- `src/app/` — pages: `/host` starts a room, `/r/<CODE>` joins, `/world/...`, `/play`, `/account`.
- `art/` — Python scripts that draw every illustration; `npm run art:sync` copies results into `public/`.
- `public/cinematics/` — the four opening films (rendered in a separate project, `../one-more-clue-videos`, not included here).
- `docs/` — case system, playtest plan, world overhaul plan.
- `docs/project-memory/` — **notes kept by Claude across sessions**: design decisions, what is done, what is still open, and the owner's preferences. `MEMORY.md` there is the index. Read the relevant note before working on that area.
- `.agents/`, `.claude/skills/` — skill instructions used by Claude Code (React, Supabase, game design audits, etc.). Useful reading, not app code.
- `.data/` — local dev storage (rooms, waitlist) and screenshot scripts.
- `.git/` — full history is included.

## How the owner likes to work (important)

- Explain things in plain, simple words. Show, don't describe: mockups and screenshots over long text.
- Keep puzzles **easy and generous**. Losing players to frustration is worse than too easy.
- The game is **picture-led**: clues are shown as images/objects, not long text.
- Design options must look clearly different (palette, light vs dark, type), not variations on the same look. Discuss before big visual changes.
- No drawn human hands in the films.
- Cases stay capped at 4 players.
- Marketing is handled elsewhere; focus on making the game better.
- Commit or push only when asked; work on a branch, and open a pull request to merge into `main`.

## Local quirks (Windows laptop)

- Check port 3000 isn't held by an old dev server before starting a new one.
- For local tests use the dev server (rooms stored in `.data/rooms/`). Running `next start` with the real `.env.local` writes to the **live** Redis.
- If TypeScript says `phaser` can't be found, run `npm install`.

## What's next (as of 2026-11-29)

From `docs/project-memory/`: Archivist check and interrogation polish in the world game, the real phone, phase 9 of the animation overhaul; a real-player playtest is the next big gate. See `animation-overhaul.md` and `playtest-status.md`.
