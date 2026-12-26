---
name: local-preview
description: "Quirks of running and screenshotting the site locally on this Windows machine (slow dev compiles, orphaned dev servers, stale pane screenshots)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 88d3ca8f-e03a-4fe3-a842-10d96952ebc0
  modified: 2026-11-14T19:30:34.598Z
---

Learned 2026-11-14 while shooting lobby before/after screens:
- `next dev` takes ~45 s to start, and each route's first compile takes 30–175 s (the home page longest). Budget for it, or curl the route once to warm it before shooting.
- `preview_stop` once left the old `next dev` running on port 3000, so the next `preview_start` moved to 3001 with two servers writing the same `.next`. Check port 3000's owner (Get-NetTCPConnection + Win32_Process) and stop the stale one first.
- While the browser pane is hidden its screenshots come out stale or half-scrolled. Use headless Chrome over CDP instead, like `.data/shoot-screens.mjs`. For a full-page phone shot, read `scrollHeight`, then `Emulation.setDeviceMetricsOverride` to that height before `Page.captureScreenshot`. Make test players with `POST /api/rooms` and `/api/rooms/<CODE>/join` (curl with a cookie jar) and pass the `omc_room_<CODE>` cookie.
- The lobby's voice button only shows once the LiveKit pass and library have loaded, so wait ~15 s before shooting it on the dev server.
- Always shoot new screens at laptop width (1366×768) as well as phone. The first cinema picker was capped at phone width and the user saw it on a laptop as a narrow strip in a black page (fixed in PR #28). The room page renders client-side, so grepping its server HTML for new classes proves nothing.
- The app stops the preview dev server between turns. Check port 3000 is free, then preview_start again.
- 2026-11-20: on battery the laptop drops into Modern Standby mid-task (the app's keep-awake doesn't hold on battery), freezing timed runs for minutes. After any benchmark, check the System log for Kernel-Power 506/507 and redo runs it overlapped. Four headless Chromes plus a dev server also stall tabs for 0.3–8 s on this i7-1355U; use `next start` (lab needs PRESENCE_LAB=1) for steadier browser numbers.
- 2026-11-20: sibling worktrees run their own servers on the launch.json ports (3010 was another worktree's `next start`, which has a real `.env.local`, so a test room landed in the live Redis). Check a port's owner (Get-NetTCPConnection + Win32_Process) before starting or curling a server, and pick a free port. `next start` always needs Upstash: for local production runs point KV_REST_API_URL at a throwaway local stand-in, never the real database.
- Chrome's CPU throttling (4x) is unreliable on this hybrid i7-1355U: the throttled renderer drifts onto efficiency cores and even idle frames got 3x worse over one session. Trust full-speed frame numbers plus CPU profiles, and real phones.

Related: [[landing-page-direction]], [[playtest-status]].

2026-11-25: the main checkout's node_modules was missing `phaser` (installed only in the worktrees that added it), so `tsc` showed 16 errors in src/components/world/scene.ts and `next build` failed with "Can't resolve 'phaser'". `npm install` fixed both. If those errors show up, check node_modules before blaming the code.
- 2026-11-25: I broke the rule above. I ran `site-prod` (next start on 3010) with the main checkout's real `.env.local`, and opening /world/case-001 made test room FDQ4 in live Redis (it expires by ROOM_TTL_SECONDS). For world checks use the dev server (file store). Phaser doesn't draw while the pane is hidden, so shoot it with headless Chrome. A scratch script that opens a fresh world room at 1366x768 and clicks "Whole building" worked.
