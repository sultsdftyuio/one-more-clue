---
name: minigames
description: "Mini-games are optional side activities in the world that help a bit while solving the case; fun, short, visual, no long text (user, 2026-11-20)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 7010db43-4f30-4433-87b8-c69ea838ce37
  modified: 2026-11-20T12:26:46.990Z
---

The user wants mini-games as side activities that help players a little while they solve the case, not as the main way clues are won. They must be fun, short and visual, with no long text.

**Why:** the case flow stays as it is, players who are waiting get something to do, and the world feels alive ([[animation-overhaul]]). Also fits [[keep-puzzles-easy]].

**How to apply:** rewards are small help, never a clue itself (proposed 2026-11-20: Coffee = next question or search costs no time, Lightbulb = a glow on one place worth a look, Sore spot = the topic that makes a suspect uneasy; every suspect has one, innocent ones too (replaced the first idea, a Tell that showed whether someone was lying, which the user called over the top)). 10-30 seconds, one thumb, icons and motion instead of words, no fail state (a miss just gives less). Proposed families, still under discussion: odd jobs around the building, favours for suspects, short team events (e.g. "Lights out" when the storm cuts the power). Reuse a few moves (tap timing, hold and release, spin tiles, flick, drag in order) with new skins per case.

Mockups on the design canvas, version 10 (2026-11-20), row "Side mini-games": Coffee run (lobby drinks machine, tap on green, wins Coffee), Penalty with Ozzy (Ozzy in goal, swipe to shoot, wins his Sore spot: the match), Lights out (team event: the storm cuts the power, each phone flips its own fuse within 20 s, wins a Lightbulb each). CSS/SVG boards with no long text; copies in art/mockups/case001/boards/. Version 11 adds a second row with the other five: Print it (maker-space 3D printer, tap to stack, Lightbulb), Rewire (corridor fuse cupboard, turn tiles, Lightbulb), Tea for Squires (drag tea bag, water, milk into his No.1 PROF mug, Sore spot: the visitor sheet), Breathe with Priya (hold and release three times, Sore spot: the battery), Race Rena (trace the wire before her, Sore spot: leaving at nine, the same story Squires tells so it can't single her out). All eight Case 001 mini-games are now mocked.

Detail pass, canvas version 12 (2026-11-20): every board got richer surroundings (lobby props, floodlit stadium with a 2-1 scoreboard, storm clouds and a torch beam on the dark fuse box, a rainy window and pendant lamp in the kitchen, Lab 4 behind Priya, parts and tools around the breadboard), more machine parts, more juice (coin, dust puff, sparks, splashes, shakes, ball shadow and trail, bulb flicker), and one shared win moment: the reward icon flies into the header chip, the chip pulses, and the card gets three stars. The script that applied it is art/mockups/case001/polish.py.

