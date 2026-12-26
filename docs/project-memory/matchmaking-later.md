---
name: matchmaking-later
description: "Find a team" (playing with strangers worldwide) parked by the user on 2026-11-11; the agreed design and the signal to start
metadata:
  type: project
---

2026-11-11: the user asked for worldwide play with strangers, with bots filling empty seats after a timer. After seeing the numbers they chose to park it ("Yes, park it"). Remote friends (Apart: link, chat, voice) already works and is not part of this.

Agreed design for when it is built:
- "Find a team" queue: wait up to about 45 seconds, start the moment 4 people are in, otherwise start with whoever is there (2–3 players already work, roles double up). Bots only for a player who is completely alone.
- Bots must stop counting in votes first: today they copy the first human voter, so with 2 humans + 2 bots the first voter always wins. Bots are also off on the live site (`GAME_TEST_BOTS`).
- Rules for strangers: report, mute, kick by vote; voice off by default, preset messages and text first.
- Before any of it: a stress test with bots, saved games and backups (rooms live only in Redis with an expiry), and the paid plans in [[infrastructure-capacity]].

**Why:** the search is instant, but the wait depends on the crowd: about 20 people searching per hour means ~9 minutes for a full team, ~240 per hour means ~45 seconds. With today's traffic the queue would mostly hand out bots, and no real person has played beside a bot or played Case 001 at all ([[playtest-status]]).

**How to apply:** don't propose building the queue until the friends playtest has happened and traffic shows demand. A good signal is how many people open a room and sit alone in the lobby (not checked whether that is counted). Related parked idea: [[extra-roles-later]].
