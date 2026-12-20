import type { CaseFile } from "@/lib/game/types";
import { case004World } from "./case-004.world.ts";

/**
 * Case 004: Snowed In.
 *
 * Truth: Otto Brennan, the lodge owner, stole the Aurora necklace to save his
 * bankrupt lodge. He took Greta's master keycard at 8:30, used it to open the
 * breaker room at 11:59:40, cut the power at midnight, unlocked the display
 * case with his own key in the dark, slipped out the back door and hid the
 * necklace inside the snowman. His cane left a hole beside every left
 * footprint in snow that had stopped falling at 11:30.
 *
 * What makes it different: a locked room. Nobody could arrive or leave, so
 * the necklace never left the lodge. The stolen keycard frames Greta.
 *
 * Hand-offs: Otto blames the storm → the Tech checks the power company;
 * the Tech's display-case alarm says a key opened it → the Interviewer asks
 * who holds one; the breaker room log names Greta's card → the front desk
 * book shows it was stolen and the countdown video puts Greta at the
 * microphone; Lily says Otto went to check the boiler → the Tech's boiler-room
 * log says nobody did; Lily mentions the snowman → the Photographer reads the
 * footprints. Searches for things the records don't hold answer with a
 * pointer (`searchNotes`).
 */
export const case004: CaseFile = {
  id: "case-004",
  code: "Case 004",
  title: "Snowed In",
  tagline: "A blizzard, a blackout at midnight, and a diamond that never left the building.",
  theme: "frost",
  // Rendered by one-more-clue-videos/omc_cinema/case004_film.py. Hidden clue: a faint tap beside every other footstep in the dark.
  cinematic: {
    video: "/cinematics/case-004.mp4",
    poster: "/cinematics/case-004.jpg",
    wide: { video: "/cinematics/case-004-wide.mp4", poster: "/cinematics/case-004-wide.jpg" },
  },
  deadline: {
    what: "The plough clears the road at 9:00 AM",
    start: "12:30 AM",
    end: "9:00 AM",
    lost: "9:00 AM. The plough clears the road and everyone goes home. Whoever took the Aurora only has to wait for the thaw.",
  },
  // The map of the night, for the Archivist: the lounge around midnight, minute by minute, from 23:50 to 00:25.
  // Otto says he never left his armchair, or went to the boiler; the video and the boiler room say he was neither
  // place. Greta's card is at the breaker room while Greta is at the mic, and while the card is reported missing.
  nightMap: {
    from: "23:50",
    to: "00:25",
    moment: 1,
    height: 66,
    rooms: [
      { id: "lounge", name: "Lounge", x: 3, y: 4, w: 46, h: 34, note: "Fire, armchair, the Aurora" },
      { id: "breaker", name: "Breaker room", x: 51, y: 4, w: 24, h: 23, note: "Main switch" },
      { id: "boot", name: "Boot room", x: 51, y: 29, w: 24, h: 9, note: "Back door" },
      { id: "boiler", name: "Boiler room", x: 3, y: 40, w: 30, h: 23 },
      { id: "garden", name: "Back garden", x: 35, y: 40, w: 40, h: 23, outdoor: true, note: "The snowman" },
      { id: "unaccounted", name: "Unaccounted for", x: 78, y: 4, w: 20, h: 29, away: true },
      { id: "missing", name: "Reported missing", x: 78, y: 35, w: 20, h: 28, away: true },
    ],
    things: [
      { id: "aurora", name: "The Aurora", icon: "gem" },
      { id: "card", name: "Greta's keycard", icon: "card" },
    ],
    sightings: [
      // Otto: in his armchair at 23:58, gone at 23:59:55 (not in the boiler room either), back with snowy slippers at 00:02.
      { evidence: "detail-seated", who: "circle", room: "lounge", at: "23:58" },
      { evidence: "question-otto-midnight", who: "circle", room: "lounge", at: "23:55", until: "00:05", says: true },
      { evidence: "detail-chair", who: "circle", room: "unaccounted", at: "00:00" },
      { evidence: "question-lily-missing", who: "circle", room: "boiler", at: "23:59", until: "00:02", says: true },
      { evidence: "crack-otto-boiler", who: "circle", room: "boiler", at: "23:59", until: "00:02", says: true },
      { evidence: "boiler-log", who: "circle", room: "unaccounted", at: "23:59", until: "00:02" },
      { evidence: "crack-otto-snowman", who: "circle", room: "garden", at: "00:01", says: true },
      { evidence: "detail-snowy-slippers", who: "circle", room: "lounge", at: "00:02" },
      // Greta: at the mic for the countdown, while the door log names her card at the breaker room.
      { evidence: "detail-greta-mic", who: "rectangle", room: "lounge", at: "23:58" },
      { evidence: "door-log", who: "rectangle", room: "breaker", at: "23:59", says: true },
      { evidence: "detail-greta-counting", who: "rectangle", room: "lounge", at: "00:00" },
      // Greta's keycard: reported missing since 20:30, and opening the breaker room at 23:59:40.
      { evidence: "front-desk", who: "card", room: "missing", at: "23:50", until: "00:25" },
      { evidence: "door-log", who: "card", room: "breaker", at: "23:59" },
      // The Aurora: on display in the lounge, its case unlocked with a key at 00:00:15, gone by 00:02.
      { evidence: "front-desk", who: "aurora", room: "lounge", at: "23:50", until: "00:00" },
      { evidence: "detail-case", who: "aurora", room: "lounge", at: "23:58" },
      { evidence: "case-alarm", who: "aurora", room: "lounge", at: "00:00" },
      { evidence: "statement-agatha", who: "aurora", room: "unaccounted", at: "00:02", until: "00:25", says: true },
      { evidence: "detail-empty-case", who: "aurora", room: "unaccounted", at: "00:02" },
      // Lily and Sir Reginald: in the lounge for the countdown, on Lily's own video.
      { evidence: "photo-countdown", who: "triangle", room: "lounge", at: "23:58" },
      { evidence: "video-still", who: "triangle", room: "lounge", at: "23:58", until: "00:02" },
      { evidence: "video-still", who: "square", room: "lounge", at: "23:58", until: "00:02" },
    ],
  },
  minPlayers: 2,
  maxPlayers: 4,
  story: [
    { kind: "title", text: "Pinecrest Lodge", sub: "New Year's Eve · midnight" },
    { kind: "narration", text: "The road has been closed since six. Nobody has come in or out. Inside, the countdown to midnight." },
    { kind: "line", who: "rectangle", text: "Five, four, three, two, one… Happy New Y—" },
    { kind: "effect", effect: "blackout", text: "…" },
    { kind: "narration", text: "Two minutes of darkness. When the lights came back, the Aurora necklace was gone from its case." },
    { kind: "message", from: "Dame Agatha Ashford", time: "12:03 AM", text: "Nobody leaves this room. Not that any of you can." },
    { kind: "narration", text: "The necklace is still somewhere in this lodge. So is the person who took it." },
  ],
  briefing:
    "At midnight on New Year's Eve the lights went out at snowbound Pinecrest Lodge. When they came back two minutes later, Dame Agatha's diamond necklace, the Aurora, was gone from its display case. The road has been closed since 6 PM, so nobody could arrive or leave. Find out who took it, and how.",
  suspects: [
    { id: "circle", art: "circle", name: "Otto Brennan", role: "Lodge owner", look: "c004-otto", blurb: "Your host. Very keen on everyone's comfort, and on his old fireplaces." },
    { id: "triangle", art: "triangle", name: "Lily Ashford", role: "Dame Agatha's niece", look: "c004-lily", blurb: "Nervous. Films everything on her phone." },
    { id: "square", art: "square", name: "Sir Reginald Pike", role: "Auctioneer", look: "c004-reginald", blurb: "Selling the Aurora tomorrow at ten. Holds a key to its case." },
    { id: "rectangle", art: "rectangle", name: "Greta Holm", role: "Mountain guide", look: "c004-greta", blurb: "Runs the lodge's ski trips. Has a master keycard." },
  ],
  roles: [
    { id: "tech", core: true, ability: "search", name: "Tech", blurb: "You're in the lodge's systems: power, doors, keycards, the weather station. Type a name or thing to pull its records. Tap words in any evidence to search them. Locked files need a password from a teammate." },
    { id: "interviewer", core: true, ability: "interview", name: "Interviewer", blurb: "You run the interrogation room. Ask questions, then show suspects something from the board to crack their story. Questions take time; leads are free." },
    { id: "photographer", core: true, ability: "inspect", name: "Photographer", blurb: "You have the camera. Zoom into any photo or camera still and shoot what looks off. Only you can, even on photos others pin." },
    { id: "archivist", core: true, ability: "crosscheck", name: "Archivist", blurb: "You keep the wall. Tie two pieces with red string: if they can't both be true, you've caught a lie. Arrange the wall, and present proof when the team is ready." },
    { id: "lookout", core: false, ability: "none", name: "Lookout", blurb: "You talked to the night porter. He hears every door in the place." },
    { id: "profiler", core: false, ability: "none", name: "Profiler", blurb: "You know everyone staying at the lodge." },
  ],
  chapters: [
    {
      title: "Lights out",
      intro: "Otto blames the storm. Find out what really caused the blackout.",
      story: [],
      checkpoint: {
        question: "What caused the blackout at midnight? Show what settles it.",
        proves: ["power-log", "grid-report", "insight-storm"],
        reveal: "The power company had no outages tonight. The lodge's main breaker was switched off by hand at 23:59:58, and on again two minutes later.",
        replay: {
          moments: [
            { at: "22:00", evidence: "grid-report", quote: "Lines inspected 22:00: undamaged" },
            { at: "23:59", evidence: "power-log", quote: "23:59:58 · Main breaker OFF · switched by hand" },
            { at: "00:02", evidence: "power-log", quote: "00:02:05 · Main breaker ON · switched by hand (night porter)" },
          ],
          say: "No storm. Someone switched the lodge off by hand.",
        },
      },
      hints: [
        "Check whether the storm actually cut anyone else's power.",
        "The lodge's own power log says how the lights went out.",
      ],
    },
    {
      title: "The master key",
      intro: "Someone walked into the breaker room just before midnight. Find out whose keycard let them in.",
      story: [
        { kind: "narration", text: "Not the storm. Somebody switched the lodge off by hand, from the breaker room." },
        { kind: "line", who: "circle", text: "The breaker room? Only staff cards open that door. Greta has one…" },
      ],
      checkpoint: {
        question: "Whose keycard opened the breaker room at 23:59:40? Show what proves it.",
        proves: ["door-log", "insight-stolen-card", "insight-not-greta"],
        reveal: "Greta's card opened the breaker room. But she reported it stolen at 8:30, and at 23:59:55 she was on the microphone upstairs.",
        replay: {
          moments: [
            { at: "20:30", evidence: "front-desk", quote: "20:30 · G. Holm reports MASTER-2 keycard missing" },
            { at: "23:59", evidence: "door-log", quote: "23:59:40 · Breaker room · keycard MASTER-2 (G. Holm)" },
            { at: "23:59", evidence: "detail-greta-counting" },
          ],
          say: "Greta's card, but not Greta's hand.",
        },
      },
      hints: [
        "The Tech can pull the lodge's door log.",
        "Whose card it was isn't the same as who was holding it. Check the front desk book.",
      ],
    },
    {
      title: "Footprints",
      intro: "Greta's card, but not Greta. The snow stopped at 11:30. Find who went outside, and why.",
      story: [
        { kind: "line", who: "rectangle", text: "My card was stolen at half eight, and I was counting down on the mic! Everyone saw me!" },
        { kind: "narration", text: "Someone used Greta's card. And during the blackout, the back door opened for fifty seconds." },
        { kind: "narration", text: "The snow stopped falling at 11:30. Whatever went out that door left tracks." },
      ],
      hints: [
        "Ask who built the snowman, and look at the garden photo closely.",
        "Something about the footprints only fits one person in the lodge.",
        "Why would anyone need £180,000 badly? The Tech can check the lodge's bank.",
      ],
    },
  ],
  searchNotes: [
    { terms: ["otto", "brennan"], text: "O. Brennan: the owner's records are the lodge's own. Check something he's told you." },
    { terms: ["greta", "holm"], text: "G. Holm: staff keycard MASTER-2. Every swipe is in the door log." },
    { terms: ["breaker", "breakerroom", "door", "doors", "keycard"], text: "The door system is still rebooting after the blackout. Try again shortly." },
    { terms: ["lily", "ashford", "agatha", "dame"], text: "The Ashfords are guests. Guests have a room card and nothing else in the system." },
    { terms: ["reginald", "pike", "auction", "auctioneer"], text: "Sir R. Pike is a guest. His auction papers travel with him, not in the lodge's systems." },
    { terms: ["grid", "storm", "outage", "outages", "alpinepower", "powercompany"], text: "Alpine Power will check for outages if someone's claiming one. Who is?" },
    { terms: ["bank", "alpinebank", "loan", "money"], text: "Bank files need a reason. Is anyone here short of money?" },
    { terms: ["boiler", "boilerroom", "heating"], text: "The boiler kept the lodge at 21 °C all night. Who's been talking about it?" },
    { terms: ["snowman"], text: "A snowman isn't in any system. Ask who built it." },
  ],
  interrogation: {
    suspect: "circle",
    strikes: 3,
    opening: "Me? In my own lodge? I've made you all very comfortable, you know. Go on, then. Ask.",
    claims: [
      {
        id: "storm",
        text: "It was the storm. These old lines can't take the weight of the snow.",
        lie: { breaks: ["grid-report", "power-log", "insight-storm", "crack-otto-fusebox"], crack: "So the lines held. How lovely for the lines." },
      },
      {
        id: "chair",
        text: "I was in my armchair by the fire, counting down with everyone else.",
        lie: { breaks: ["detail-chair", "insight-armchair", "question-lily-missing", "insight-boiler", "crack-otto-boiler", "insight-boiler-otto"], crack: "I popped out to check the boiler. A host's work is never done." },
      },
      { id: "key", text: "Yes, I keep a key to the case. So does Sir Reginald." },
      {
        id: "card",
        text: "The log says Greta's card. I'd start with Greta.",
        lie: { breaks: ["front-desk", "insight-stolen-card", "detail-greta-counting", "insight-not-greta"], crack: "Stolen, was it? There's a lot of that going around." },
      },
      { id: "knee", text: "I've walked with a cane since my fall in '19." },
      {
        id: "outside",
        text: "Go outside? At minus fifteen, on this knee? I never left the building.",
        lie: { breaks: ["detail-holes", "insight-cane", "detail-snowy-slippers", "crack-otto-snowman"], crack: "Slippers get damp. It's a damp lodge." },
      },
      {
        id: "money",
        text: "The lodge is doing very nicely, thank you. I've no need of anyone's diamonds.",
        lie: { breaks: ["bank-letter"], crack: "The bank is being very dramatic about January." },
      },
    ],
    walkout: "I have been a patient host. The road opens at nine. Goodnight.",
  },
  evidence: [
    // ----- Chapter 1: lights out ----------------------------------------------
    {
      id: "power-log",
      role: "tech",
      chapter: 1,
      access: { kind: "desk" },
      title: "Lodge power log",
      body: {
        type: "log",
        source: "Pinecrest Lodge · power",
        rows: [
          { time: "23:59:58", text: "Main breaker OFF · switched by hand" },
          { time: "00:02:05", text: "Main breaker ON · switched by hand (night porter)" },
          { time: "", text: "Grid supply: normal all night" },
        ],
      },
    },
    {
      id: "statement-agatha",
      role: "interviewer",
      chapter: 1,
      access: { kind: "desk" },
      title: "Dame Agatha's statement",
      body: {
        type: "statement",
        speaker: "Dame Agatha Ashford",
        text: "At midnight the lights went out. Two minutes later my Aurora was gone. The glass wasn't broken. The case had been unlocked, as neat as you like.",
      },
    },
    {
      id: "front-desk",
      role: "archivist",
      chapter: 1,
      access: { kind: "desk" },
      title: "Front desk book",
      body: {
        type: "log",
        source: "Pinecrest Lodge · front desk",
        rows: [
          { time: "18:00", text: "Road closed by snow. No arrivals or departures." },
          { time: "20:30", text: "G. Holm reports MASTER-2 keycard missing" },
          { time: "23:00", text: "Aurora necklace placed on display, lounge" },
        ],
      },
    },
    {
      id: "photo-countdown",
      role: "photographer",
      chapter: 1,
      access: { kind: "desk" },
      title: "Lily's countdown photo",
      body: {
        type: "scene",
        caption: "Lily's phone · 23:58 · the lounge",
        look: "office",
        // Painted by one-more-clue-videos/omc_cinema/case004_photos.py, which keeps the same tap areas.
        image: "/evidence/case004-countdown.webp",
        items: [
          { kind: "area", x: 84, y: 26, w: 13, h: 16, hotspot: "clock" },
          { kind: "area", x: 0, y: 12, w: 13, h: 48, hotspot: "case" },
          { kind: "area", x: 27, y: 24, w: 15, h: 37, hotspot: "greta" },
        ],
      },
    },
    {
      id: "detail-case",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-countdown", hotspot: "case" },
      title: "The Aurora at 23:58",
      body: { type: "finding", text: "The Aurora in its glass case, 23:58." },
    },
    {
      id: "detail-greta-mic",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-countdown", hotspot: "greta" },
      title: "Greta at the mic",
      body: { type: "finding", text: "Greta at the microphone." },
    },
    {
      id: "detail-countdown-clock",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-countdown", hotspot: "clock" },
      title: "The lounge clock",
      body: { type: "finding", text: "The lounge clock: 23:58." },
    },
    {
      id: "grid-report",
      role: "tech",
      chapter: 1,
      after: ["question-otto-power"],
      access: { kind: "search", terms: ["grid", "alpinepower", "powercompany", "outage", "outages", "storm"] },
      title: "Alpine Power outage map",
      body: {
        type: "log",
        source: "Alpine Power · outages tonight",
        rows: [
          { time: "All night", text: "Pinecrest valley: no outages" },
          { time: "", text: "Lines inspected 22:00: undamaged" },
        ],
      },
    },
    {
      id: "case-alarm",
      role: "tech",
      chapter: 1,
      access: { kind: "search", terms: ["case", "displaycase", "casealarm", "alarm", "aurora", "necklace", "glass"] },
      title: "Display case alarm",
      body: {
        type: "log",
        source: "Lounge · Aurora display case · battery alarm",
        rows: [
          { time: "23:00:00", text: "Case locked · alarm armed" },
          { time: "00:00:15", text: "Unlocked with a key · alarm off" },
          { time: "", text: "No glass broken · no forced entry" },
        ],
      },
    },
    {
      id: "question-otto-power",
      role: "interviewer",
      chapter: 1,
      access: { kind: "interview", suspect: "Otto Brennan", question: "What happened to the power?" },
      title: "Otto: the power",
      body: { type: "statement", speaker: "Otto Brennan", text: "The storm, surely. Happens every winter. The old lines up here can't take the weight of the snow." },
    },
    {
      id: "question-reginald-key",
      role: "interviewer",
      chapter: 1,
      after: ["case-alarm"],
      access: { kind: "interview", suspect: "Sir Reginald Pike", question: "Who has a key to the display case?" },
      title: "Sir Reginald: the case key",
      body: { type: "statement", speaker: "Sir Reginald Pike", text: "Myself, as auctioneer, and Otto, as our host. Both kept on our persons all evening, naturally." },
    },
    {
      id: "insight-storm",
      role: "archivist",
      chapter: 1,
      access: { kind: "crosscheck", pair: ["question-otto-power", "grid-report"], quotes: ["The storm, surely.", "All night · Pinecrest valley: no outages"] },
      title: "No storm damage",
      body: { type: "finding", text: "Otto: the storm. Alpine Power: no outages in the valley all night." },
    },
    {
      id: "crack-otto-fusebox",
      role: "interviewer",
      chapter: 1,
      access: { kind: "press", suspect: "Otto Brennan", against: "question-otto-power", breaks: ["grid-report", "power-log", "insight-storm"] },
      title: "Otto: the fuse box",
      body: { type: "statement", speaker: "Otto Brennan", text: "Not the storm, then. That old fuse box trips if you so much as look at it. Ask anyone." },
    },
    {
      id: "guest-notes",
      role: "profiler",
      chapter: 1,
      access: { kind: "desk" },
      title: "Notes on the guests",
      body: {
        type: "document",
        text: "Otto: bought the lodge in 2019. Hasn't had a full season since.\nLily: films everything. Adores her aunt.\nSir Reginald: insured the Aurora for the auction.\nGreta: a guide, not a host. Doesn't love parties.",
      },
    },

    // ----- Chapter 2: the master key ------------------------------------------
    {
      id: "door-log",
      role: "tech",
      chapter: 2,
      access: { kind: "search", terms: ["breaker", "breakerroom", "doors", "door", "keycard", "master2"] },
      // Locked: the keycard register lists the owner's card.
      lock: { hint: "Door system admin. Password hint: the owner's own keycard.", answers: ["MASTER-1"] },
      title: "Lodge door log",
      body: {
        type: "log",
        source: "Pinecrest Lodge · keycard doors",
        rows: [
          { time: "23:59:40", text: "Breaker room · keycard MASTER-2 (G. Holm)" },
          { time: "00:00:50", text: "Back door · opened (battery sensor)" },
          { time: "00:01:40", text: "Back door · closed" },
        ],
      },
    },
    {
      id: "keycard-register",
      role: "archivist",
      chapter: 2,
      access: { kind: "desk" },
      title: "Keycard register",
      body: {
        type: "log",
        source: "Staff keycards",
        rows: [
          { time: "", text: "MASTER-1 · O. Brennan · opens every door" },
          { time: "", text: "MASTER-2 · G. Holm · opens every door" },
          { time: "", text: "Guest cards · own room and lounge only" },
        ],
      },
    },
    {
      id: "video-still",
      role: "photographer",
      chapter: 2,
      access: { kind: "desk" },
      title: "Lily's countdown video",
      body: {
        type: "footage",
        caption: "Lily's phone video · the lounge, around midnight",
        look: "office",
        // Painted by one-more-clue-videos/omc_cinema/case004_photos.py, which keeps the same tap areas.
        frames: [
          {
            time: "23:58:40",
            image: "/evidence/case004-video-1.webp",
            items: [{ kind: "area", x: 67, y: 30, w: 16, h: 34, hotspot: "seated" }],
          },
          {
            time: "23:59:55",
            image: "/evidence/case004-video-2.webp",
            items: [
              { kind: "area", x: 27, y: 24, w: 15, h: 37, hotspot: "greta" },
              { kind: "area", x: 67, y: 38, w: 19, h: 26, hotspot: "chair" },
            ],
          },
          { time: "00:00:30", image: "/evidence/case004-video-3.webp", items: [] },
          {
            time: "00:02:10",
            image: "/evidence/case004-video-4.webp",
            items: [
              { kind: "area", x: 0, y: 12, w: 19, h: 48, hotspot: "empty-case" },
              { kind: "area", x: 65, y: 24, w: 22, h: 46, hotspot: "back" },
            ],
          },
        ],
      },
    },
    {
      id: "detail-greta-counting",
      role: "photographer",
      chapter: 2,
      after: ["door-log"],
      access: { kind: "inspect", scene: "video-still", hotspot: "greta" },
      title: "Greta, counting down",
      body: { type: "finding", text: "23:59:55: Greta at the mic, counting down." },
    },
    {
      id: "detail-chair",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "video-still", hotspot: "chair" },
      title: "The armchair by the fire",
      body: { type: "finding", text: "Otto's armchair by the fire: empty, no cane on the armrest." },
    },
    {
      id: "detail-seated",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "video-still", hotspot: "seated" },
      title: "23:58:40",
      body: { type: "finding", text: "Otto in his armchair by the fire, cane on the armrest." },
    },
    {
      id: "detail-snowy-slippers",
      role: "photographer",
      chapter: 2,
      after: ["question-lily-missing"],
      access: { kind: "inspect", scene: "video-still", hotspot: "back" },
      title: "00:02:10",
      body: { type: "finding", text: "Otto in his armchair, out of breath, snow melting on his slippers." },
    },
    {
      id: "detail-empty-case",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "video-still", hotspot: "empty-case" },
      title: "The empty case",
      body: { type: "finding", text: "The display case: empty, door open, lock unbroken." },
    },
    {
      id: "question-greta-card",
      role: "interviewer",
      chapter: 2,
      after: ["door-log"],
      access: { kind: "interview", suspect: "Greta Holm", question: "Where was your keycard tonight?" },
      title: "Greta: her keycard",
      body: { type: "statement", speaker: "Greta Holm", text: "Gone from my jacket in the boot room by half eight. I reported it at the desk straight away. Ask the book." },
    },
    {
      id: "question-lily-missing",
      role: "interviewer",
      chapter: 2,
      after: ["detail-chair"],
      access: { kind: "interview", suspect: "Lily Ashford", question: "Was anyone missing from the countdown?" },
      title: "Lily: who was missing",
      body: { type: "statement", speaker: "Lily Ashford", text: "Otto. He said he had to check the boiler. He was back the second the lights came on." },
    },
    {
      id: "question-otto-midnight",
      role: "interviewer",
      chapter: 2,
      access: { kind: "interview", suspect: "Otto Brennan", question: "Where were you at midnight?" },
      title: "Otto: midnight",
      body: { type: "statement", speaker: "Otto Brennan", text: "Right there in my armchair by the fire, counting down with everyone else." },
    },
    {
      id: "boiler-log",
      role: "tech",
      chapter: 2,
      afterAny: ["question-lily-missing", "crack-otto-boiler"],
      access: { kind: "search", terms: ["boiler", "boilerroom", "heating"] },
      title: "Boiler room",
      body: {
        type: "log",
        source: "Pinecrest Lodge · boiler room door",
        rows: [
          { time: "18:10", text: "Opened · keycard MASTER-1 (O. Brennan) · nightly check" },
          { time: "", text: "No other entries tonight" },
        ],
      },
    },
    {
      id: "insight-boiler",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["question-lily-missing", "boiler-log"], quotes: ["He said he had to check the boiler.", "No other entries tonight"] },
      title: "Nobody checked the boiler",
      body: { type: "finding", text: "Lily: Otto went to check the boiler. Boiler room: nobody in after 18:10." },
    },
    {
      id: "crack-otto-boiler",
      role: "interviewer",
      chapter: 2,
      access: { kind: "press", suspect: "Otto Brennan", against: "question-otto-midnight", breaks: ["detail-chair", "insight-armchair", "question-lily-missing", "detail-snowy-slippers"] },
      title: "Otto: stepping out",
      body: { type: "statement", speaker: "Otto Brennan", text: "I stepped out for a moment. The boiler was making that noise again." },
    },
    {
      id: "insight-boiler-otto",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["crack-otto-boiler", "boiler-log"], quotes: ["The boiler was making that noise again.", "No other entries tonight"] },
      title: "No boiler, no noise",
      body: { type: "finding", text: "Otto: he went to see to the boiler. Boiler room: nobody in after 18:10." },
    },
    {
      id: "insight-armchair",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["question-otto-midnight", "detail-chair"], quotes: ["Right there in my armchair by the fire, counting down with everyone else.", null] },
      title: "The empty armchair",
      body: { type: "finding", text: "Otto: in his armchair at midnight. Video, 23:59:55: the armchair's empty." },
    },
    {
      id: "insight-stolen-card",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["door-log", "front-desk"], quotes: ["23:59:40 · Breaker room · keycard MASTER-2 (G. Holm)", "20:30 · G. Holm reports MASTER-2 keycard missing"] },
      title: "A stolen card",
      body: { type: "finding", text: "Door log: Greta's card at the breaker room, 23:59:40. Front desk: reported missing at 20:30." },
    },
    {
      id: "insight-not-greta",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["door-log", "detail-greta-counting"], quotes: ["23:59:40 · Breaker room · keycard MASTER-2 (G. Holm)", null] },
      title: "Not Greta's hand",
      body: { type: "finding", text: "Door log: Greta's card at the breaker room, 23:59:40. Video, 23:59:55: Greta at the mic." },
    },
    {
      id: "porter-message",
      role: "lookout",
      chapter: 2,
      access: { kind: "desk" },
      title: "The night porter",
      body: {
        type: "chat",
        title: "Night porter",
        messages: [
          {
            from: "Henrik (porter)",
            time: "12:10 AM",
            text: "Heard the back door bang during the blackout. Then a tap-tap on the boot room tiles. Found the breaker room open and the main switch off, so I put it back on.",
          },
        ],
      },
    },

    // ----- Chapter 3: footprints ----------------------------------------------
    {
      id: "photo-garden",
      role: "photographer",
      chapter: 3,
      access: { kind: "desk" },
      title: "The back garden",
      body: {
        type: "scene",
        caption: "Taken by Greta · 00:20 · the back garden, no lights",
        look: "snow",
        dark: true,
        // Painted by one-more-clue-videos/omc_cinema/case004_photos.py, which keeps the same tap areas.
        image: "/evidence/case004-garden.webp",
        items: [
          { kind: "area", x: 40, y: 68, w: 34, h: 14, hotspot: "prints" },
          { kind: "area", x: 22, y: 72, w: 18, h: 22, hotspot: "holes" },
          { kind: "area", x: 72, y: 24, w: 14, h: 17, hotspot: "snowman" },
        ],
      },
    },
    {
      id: "detail-prints",
      role: "photographer",
      chapter: 3,
      after: ["weather-station"],
      access: { kind: "inspect", scene: "photo-garden", hotspot: "prints" },
      title: "Fresh footprints",
      body: { type: "finding", text: "One set of footprints, back door to the snowman and back, no snow inside them." },
    },
    {
      id: "detail-holes",
      role: "photographer",
      chapter: 3,
      access: { kind: "inspect", scene: "photo-garden", hotspot: "holes" },
      title: "Small round holes",
      body: { type: "finding", text: "A small round hole beside every left footprint." },
    },
    {
      id: "detail-snowman",
      role: "photographer",
      chapter: 3,
      after: ["question-lily-snowman"],
      access: { kind: "inspect", scene: "photo-garden", hotspot: "snowman" },
      title: "The snowman's head",
      body: { type: "finding", text: "The snowman's head: crooked, patted smooth, a dark patch of wet snow." },
    },
    {
      id: "weather-station",
      role: "tech",
      chapter: 3,
      access: { kind: "search", terms: ["weather", "snow", "snowfall", "weatherstation"] },
      title: "Weather station",
      body: {
        type: "log",
        source: "Pinecrest Lodge · weather station",
        rows: [
          { time: "23:30", text: "Snowfall stopped" },
          { time: "23:30 – 06:00", text: "No new snow · −15 °C · calm" },
        ],
      },
    },
    {
      id: "bank-letter",
      role: "tech",
      chapter: 3,
      after: ["insight-cane"],
      access: { kind: "search", terms: ["bank", "alpinebank", "loan", "otto", "brennan", "money"] },
      title: "Alpine Bank",
      body: {
        type: "document",
        text: "To O. Brennan, Pinecrest Lodge.\nYour loan is in default. Unless £160,000 is repaid, the bank will take possession of the lodge on 15 January.",
      },
    },
    {
      id: "valuation",
      role: "archivist",
      chapter: 3,
      access: { kind: "desk" },
      title: "Auction valuation",
      body: { type: "document", text: "Lot 1: the Aurora necklace.\nValuation: £180,000.\nAuction: tomorrow, 10 AM, Pinecrest Lodge.\nSir R. Pike" },
    },
    {
      id: "question-lily-snowman",
      role: "interviewer",
      chapter: 3,
      access: { kind: "interview", suspect: "Lily Ashford", question: "Who built the snowman?" },
      title: "Lily: the snowman",
      body: { type: "statement", speaker: "Lily Ashford", text: "All of us, this afternoon. Otto insisted on doing the head himself, after dinner." },
    },
    {
      id: "question-otto-cane",
      role: "interviewer",
      chapter: 3,
      after: ["detail-holes"],
      access: { kind: "interview", suspect: "Otto Brennan", question: "Do you always walk with a cane?" },
      title: "Otto: the cane",
      body: { type: "statement", speaker: "Otto Brennan", text: "Since my fall in '19. Left knee. Why on earth do you ask?" },
    },
    {
      id: "question-reginald-outside",
      role: "interviewer",
      chapter: 3,
      after: ["detail-prints"],
      access: { kind: "interview", suspect: "Sir Reginald Pike", question: "Did anyone go outside tonight?" },
      title: "Sir Reginald: outside",
      body: { type: "statement", speaker: "Sir Reginald Pike", text: "Outside? It's minus fifteen and pitch black. Nobody in their right mind." },
    },
    {
      id: "question-otto-outside",
      role: "interviewer",
      chapter: 3,
      access: { kind: "interview", suspect: "Otto Brennan", question: "Did you go outside tonight?" },
      title: "Otto: outside",
      body: { type: "statement", speaker: "Otto Brennan", text: "At minus fifteen, on this knee? Never. Not once." },
    },
    {
      id: "crack-otto-snowman",
      role: "interviewer",
      chapter: 3,
      access: { kind: "press", suspect: "Otto Brennan", against: "question-otto-outside", breaks: ["detail-holes", "insight-cane", "detail-snowy-slippers", "detail-prints"] },
      title: "Otto: the snowman",
      body: { type: "statement", speaker: "Otto Brennan", text: "Only to check on the snowman. It was leaning. I'm very fond of that snowman." },
    },
    {
      id: "insight-cane",
      role: "archivist",
      chapter: 3,
      access: { kind: "crosscheck", pair: ["question-otto-cane", "detail-holes"], quotes: ["Since my fall in '19.", null] },
      title: "The cane in the snow",
      body: { type: "finding", text: "Otto: a cane since '19. The snow: a small hole by every left footprint." },
    },
  ],
  solution: {
    culprit: "circle",
    motives: [
      { id: "bank", label: "To pay off the bank before it took his lodge" },
      { id: "frame", label: "To get Greta sacked and blamed for the theft" },
      { id: "revenge", label: "Revenge on the Ashford family for an old feud" },
      { id: "prank", label: "A New Year's prank on Dame Agatha gone too far" },
    ],
    motive: "bank",
    keyEvidence: [
      "detail-holes",
      "insight-cane",
      "detail-prints",
      "detail-snowman",
      "weather-station",
      "door-log",
      "insight-armchair",
      "detail-chair",
      "insight-storm",
      "power-log",
      "bank-letter",
      "question-lily-snowman",
      "insight-stolen-card",
      "detail-snowy-slippers",
    ],
    explanation:
      "Otto owed the bank £160,000 by 15 January. He took Greta's keycard at 8:30, used it to open the breaker room and cut the power at midnight, unlocked the case with his own key in the dark, and slipped out of the back door to hide the Aurora in the snowman's head. The snow had stopped at 11:30, so his footprints, and his cane, gave him away.",
    timeline: [
      { time: "18:00", text: "The road closes. Nobody can arrive or leave." },
      { time: "20:30", text: "Greta reports her master keycard missing from the boot room." },
      { time: "After dinner", text: "Otto insists on making the snowman's head himself." },
      { time: "23:30", text: "The snow stops falling." },
      { time: "23:58", text: "Lily photographs the Aurora in its case." },
      { time: "23:58:45", text: "Otto leaves his armchair, 'to check the boiler'." },
      { time: "23:59:40", text: "Otto opens the breaker room with Greta's stolen card." },
      { time: "Midnight", text: "Otto cuts the power, then unlocks the case with his own key in the dark." },
      { time: "00:00:50", text: "He slips out of the back door and hides the necklace in the snowman's head." },
      { time: "00:02:05", text: "The porter finds the breaker off and switches it back on. Otto is back in his armchair, snow melting on his slippers." },
    ],
    confession: [
      { kind: "line", who: "circle", text: "The bank takes Pinecrest in January. One necklace would have kept it." },
      { kind: "line", who: "circle", text: "I'd have dug it out after you'd all gone home. Who searches a snowman?" },
      { kind: "line", who: "square", text: "Lot one: a slightly damp diamond necklace. Shall we start the bidding?" },
    ],
  },
  world: case004World,
};
