---
name: site-analytics
description: "How to read the live site's Vercel Web Analytics (CLI works, MCP doesn't), that the game's funnel events are never stored on Hobby, and the traffic as of 2026-11-14"
metadata:
  node_type: memory
  type: reference
  originSessionId: 88d3ca8f-e03a-4fe3-a842-10d96952ebc0
  modified: 2026-11-14T09:48:50.603Z
---

Vercel Web Analytics for project `one-more-clue` (ids in `.vercel/project.json`). The Vercel MCP connector returns 403 for this team; the signed-in Vercel CLI works:
`vercel api "/v1/query/web-analytics/visits/aggregate?projectId=<id>&teamId=<orgId>&by=route&since=<ISO>&until=<ISO>&limit=30" --method GET` (`by` can also be day, referrerHostname, deviceType, country).

Custom events (`room_created`, `game_started`, `chapter_opened`, `case_finished`, `feedback_sent` from `src/lib/analytics.ts`) are sent but never stored: the events endpoint answers 402 "requires an Enterprise or Pro plan". On Hobby only page views are counted, so the game's funnel is invisible until Vercel Pro or another store.

2026-11-14 snapshot: data starts 2026-11-10 (zeros before). By then 8 visitors / 9 views on `/`, 1 on `/new/[caseId]`, 1 on `/r/[code]` (probably the 2026-11-11 pre-flight from AE), none on `/host`. Referrers: mostly direct, plus one each from google, bing, m.facebook.

**How to apply:** check these numbers before recommending landing-page or funnel work. Vercel Pro is also needed to sell cases ([[infrastructure-capacity]]). Related: [[landing-page-direction]], [[playtest-status]].
