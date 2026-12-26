---
name: social-posting
description: "How the game's videos reach social media (through the Arcli queue, on shared accounts) and what is still unconnected"
metadata:
  node_type: memory
  type: project
  originSessionId: 9a9034bc-d05b-466d-91a7-2c97a999404b
  modified: 2026-11-01T14:00:33.671Z
---

2026-11-01: the user wants a video put in one place to go out to as many platforms as possible. They rejected a paid aggregator (Upload-Post was built, then removed the same day) in favour of connecting directly, and chose to post from the same accounts as Arcli.

`C:\Users\sulta\one-more-clue-videos` is the separate folder and chat for making and posting videos (its README.md and CLAUDE.md), split from the dev repo at the user's request on 2026-11-01. It is its own git repository with no commits yet, and needs `../one-more-clue/art` beside it. `arcli-videos/` there is a git-ignored 1.1 GB copy of Arcli's 24 projects, for reference; the originals stay put because the queue reads from them. `npm run video:post` adds the video to the Arcli queue, `C:\Users\sulta\OneDrive\Desktop\video-motion-lab-arcli\instagram` (public repo `sultsdftyuio/arcli-instagram-queue`, path in that folder's `.env.local`), and GitHub Actions publish it at the next free 12:00 or 19:00 UAE slot.

**Why:** the Instagram token lives only in GitHub secrets, which can't be read back, and renews itself, so going through the queue uses the same account without copying a login. The queue has really posted 12 Reels.

**How to apply:** only Instagram is connected (`crossPost` is empty). The YouTube, Threads, TikTok and LinkedIn code in the queue's `platforms.mjs` has only run against a mock; each needs the user to make a developer app and run `connect.mjs`. No Facebook publisher exists. TikTok stays draft-only until TikTok audits the app. As of 2026-11-01 no game video has been posted for real; the flow was tried end to end on a local copy of the queue. Never queue a real video without the user's go-ahead: approved posts go out by themselves. The queue's README figure of "6 uploads a day" is out of date; `videos.insert` has its own bucket of 100 calls a day. Google's pages disagree on whether unverified projects are forced to private, so only a real upload settles it. Related: [[cinematics]]
