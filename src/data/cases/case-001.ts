import type { CaseFile } from "@/lib/game/types";
import { case001World } from "./case-001.world.ts";

/**
 * Case 001: The Last Message.
 *
 * Truth: Rena Voss took HALO. She came to the lab as "Northgate Capital's
 * engineer", but she works for Kestrel Dynamics, a rival. Professor Squires
 * broke the rules and left her alone in Lab 4 at 9:02. At 9:12 she used
 * Priya's unlocked laptop to edit Priya's 8:40 message into "Taking HALO
 * home", took HALO with the spare key, and walked out at 9:19. Her car reached
 * Kestrel's HQ at 9:48.
 *
 * Red herrings: Priya (the edited message), Professor Squires, who lies
 * about leaving with Rena and backfills the visitor sheet to hide that he left
 * a visitor alone, and Ozzy, whose round passes Lab 4 at 9:10. Checkpoint 2
 * catches the professor's lie, so the culprit is only named in the final report.
 *
 * Ending: the team names who did it. Name Rena and she tells her story claim
 * by claim; they break each lie by presenting pinned evidence, and if they
 * catch all five she confesses.
 *
 * Hand-offs: the Archivist's chat shows the edit → the Tech searches the chat
 * history and Priya's laptop; the Photographer's 8:58 photo shows HALO still
 * there, and the Tech's search of HALO's charging dock shows it never moved
 * until 9:13; the visitor sheet gives badge V-117 and a number plate for the
 * Tech; in chapter 3 the Tech pulls the lobby camera (Ozzy names it) and pins
 * it for the Photographer, whose Kestrel lanyard sends the Tech searching again.
 * Searches for things the records don't hold answer with a pointer to a
 * teammate (`searchNotes`) instead of a blank.
 */
export const case001: CaseFile = {
  id: "case-001",
  code: "Case 001",
  title: "The Last Message",
  tagline: "A prototype vanishes. The last message says who took it. The message is lying.",
  theme: "noir",
  // Rendered by art/world/cinema/case001_film.py. Hidden clue: the laptop's clock reads 9:12 while the message is rewritten.
  cinematic: {
    video: "/cinematics/case-001.mp4",
    poster: "/cinematics/case-001.jpg",
    wide: { video: "/cinematics/case-001-wide.mp4", poster: "/cinematics/case-001-wide.jpg" },
  },
  deadline: {
    what: "The investors arrive at 9:00 AM",
    start: "12:00 AM",
    end: "9:00 AM",
    lost: "9:00 AM. The investors walk into an empty lab. HALO is gone for good, and Priya's name goes with it.",
  },
  // The map of the night, for the Archivist: where each piece puts everyone, and HALO, from 8:30 to 10.
  // Five of the six contradictions are someone (or HALO) in two places at once, so they show up here as clashes.
  nightMap: {
    from: "8:30 PM",
    to: "10:00 PM",
    height: 70,
    rooms: [
      { id: "lab4", name: "Lab 4", x: 3, y: 4, w: 42, h: 27, note: "Cabinet B" },
      { id: "lobby", name: "Lobby", x: 47, y: 4, w: 25, h: 27, note: "Security desk" },
      { id: "corridor", name: "Corridor", x: 3, y: 33, w: 69, h: 10 },
      { id: "outside", name: "Outside", x: 3, y: 46, w: 69, h: 21, outdoor: true, note: "Car park, North Gate" },
      { id: "home", name: "Gone home", x: 76, y: 4, w: 22, h: 31, away: true },
      { id: "kestrel", name: "Kestrel HQ", x: 76, y: 37, w: 22, h: 30, away: true, note: "Across town" },
    ],
    things: [{ id: "halo", name: "HALO", icon: "glasses" }],
    sightings: [
      // Priya: in the lab until quarter to nine, out of the main door at 8:45, then home.
      { evidence: "statement-priya", who: "triangle", room: "lab4", at: "8:30 PM", until: "8:44 PM", says: true },
      { evidence: "badge-log", who: "triangle", room: "lobby", at: "8:45 PM" },
      { evidence: "statement-priya", who: "triangle", room: "home", at: "8:46 PM", until: "10:00 PM", says: true },
      // HALO: "taken home" by the edited message, but on its dock in the lab until 9:13 and in the 8:58 photo.
      { evidence: "lab-chat", who: "halo", room: "home", at: "8:40 PM", until: "10:00 PM", says: true },
      { evidence: "dock-log", who: "halo", room: "lab4", at: "8:38 PM", until: "9:13 PM" },
      { evidence: "detail-halo", who: "halo", room: "lab4", at: "8:58 PM" },
      // The professor: in at 8:55, out of the building at 9:02, back at 9:41, yet his sheet signs his visitor out at 9:20.
      { evidence: "badge-log", who: "square", room: "lobby", at: "8:55 PM" },
      { evidence: "badge-log", who: "square", room: "lobby", at: "9:02 PM" },
      { evidence: "badge-log", who: "square", room: "outside", at: "9:03 PM", until: "9:40 PM" },
      { evidence: "badge-log", who: "square", room: "lobby", at: "9:41 PM" },
      { evidence: "question-squires-left", who: "square", room: "outside", at: "9:00 PM", until: "9:30 PM", says: true },
      { evidence: "crack-squires-dean", who: "square", room: "outside", at: "9:00 PM", until: "9:40 PM", says: true },
      { evidence: "visitor-sheet", who: "square", room: "lobby", at: "9:20 PM", says: true },
      { evidence: "question-squires-sheet", who: "square", room: "lobby", at: "9:41 PM", says: true },
      // Rena: in with the professor, in the lab at 8:58 and 9:10, out of the Lab 4 door at 9:14 and the lobby at 9:19,
      // her car out of the North Gate at 9:21 and at Kestrel at 9:48. Her story: out at nine with him, then straight home.
      { evidence: "badge-log", who: "rectangle", room: "lobby", at: "8:55 PM" },
      { evidence: "detail-rena", who: "rectangle", room: "lab4", at: "8:58 PM" },
      { evidence: "question-ozzy-round", who: "rectangle", room: "lab4", at: "9:10 PM" },
      { evidence: "badge-log", who: "rectangle", room: "lab4", at: "9:14 PM" },
      { evidence: "badge-log", who: "rectangle", room: "lobby", at: "9:19 PM" },
      { evidence: "detail-alone", who: "rectangle", room: "lobby", at: "9:19 PM" },
      { evidence: "anpr", who: "rectangle", room: "outside", at: "9:21 PM" },
      { evidence: "anpr", who: "rectangle", room: "kestrel", at: "9:48 PM" },
      { evidence: "question-squires-left", who: "rectangle", room: "outside", at: "9:00 PM", until: "9:30 PM", says: true },
      { evidence: "crack-squires-dean", who: "rectangle", room: "lab4", at: "9:00 PM", until: "9:15 PM", says: true },
      { evidence: "question-rena-after", who: "rectangle", room: "outside", at: "9:00 PM", says: true },
      { evidence: "question-rena-after", who: "rectangle", room: "home", at: "9:05 PM", until: "10:00 PM", says: true },
      { evidence: "crack-rena-waited", who: "rectangle", room: "lab4", at: "9:00 PM", until: "9:15 PM", says: true },
      { evidence: "crack-rena-waited", who: "rectangle", room: "home", at: "9:16 PM", until: "10:00 PM", says: true },
      // Ozzy: watching the match at the desk till nine, then his rounds, at the Lab 4 door at 9:10 and in the lab at 9:17.
      { evidence: "crack-ozzy-match", who: "circle", room: "lobby", at: "8:30 PM", until: "9:00 PM", says: true },
      { evidence: "question-ozzy-lab", who: "circle", room: "corridor", at: "8:45 PM", until: "9:17 PM", says: true },
      { evidence: "guard-tour", who: "circle", room: "lobby", at: "9:00 PM" },
      { evidence: "guard-tour", who: "circle", room: "corridor", at: "9:10 PM" },
      { evidence: "question-ozzy-round", who: "circle", room: "corridor", at: "9:10 PM", says: true },
      { evidence: "guard-tour", who: "circle", room: "lab4", at: "9:17 PM" },
      { evidence: "question-ozzy-found", who: "circle", room: "lab4", at: "9:17 PM", says: true },
    ],
  },
  // The painted building for the world game (docs/world-overhaul.md).
  world: case001World,
  minPlayers: 2,
  maxPlayers: 4,
  story: [
    { kind: "title", text: "Halden University", sub: "Innovation Lab 4 · 9:17 PM" },
    { kind: "effect", effect: "flash", text: "9:17 PM. Cabinet B, wide open." },
    { kind: "message", from: "Ozzy (security)", time: "9:17 PM", text: "Lab 4, Cabinet B is wide open. HALO is GONE. Calling it in." },
    { kind: "narration", text: "HALO: smart glasses, three years of Priya Tran's work. The investor demo is tomorrow at nine." },
    { kind: "message", from: "Priya", time: "8:40 PM", text: "Taking HALO home tonight to fix the battery, don't panic", edited: true },
    { kind: "line", who: "triangle", text: "I didn't write that. I swear I didn't write that!", shocked: true },
    { kind: "narration", text: "Four people were in the building tonight. One of them is lying. Each of you holds different evidence. Talk." },
  ],
  briefing:
    "At 9:17 PM the night guard found Cabinet B in Lab 4 open and HALO, a smart-glasses prototype, gone. The last message in the lab chat says its creator, Priya, took it home. Priya says she never wrote it. Four people were in the building. Work out who took HALO, and why.",
  suspects: [
    { id: "triangle", art: "triangle", name: "Priya Tran", role: "PhD researcher", look: "c001-priya", blurb: "Built HALO. Hasn't slept properly in a month." },
    { id: "square", art: "square", name: "Prof. Edmund Squires", role: "Lab director", look: "c001-squires", blurb: "Needs tomorrow's investor demo to go perfectly." },
    { id: "circle", art: "circle", name: "Ozzy Reyes", role: "Night security", look: "c001-ozzy", blurb: "Knows every corridor, and every football score." },
    { id: "rectangle", art: "rectangle", name: "Rena Voss", role: "Visiting engineer", look: "c001-rena", blurb: "Here from Northgate Capital, the investors. Nobody had met her before tonight." },
  ],
  roles: [
    {
      id: "tech",
      core: true,
      ability: "search",
      name: "Tech",
      blurb: "You're in the university's systems: badges, laptops, chats, cars. Type a name, number or place to pull its records. Tap words in any evidence to search them. Locked files need a password from a teammate.",
    },
    {
      id: "interviewer",
      core: true,
      ability: "interview",
      name: "Interviewer",
      blurb: "You run the interrogation room. Ask questions, then show suspects something from the board to crack their story. Questions take time; leads are free.",
    },
    {
      id: "photographer",
      core: true,
      ability: "inspect",
      name: "Photographer",
      blurb: "You have the camera. Zoom into any photo or camera still and shoot what looks off. Only you can, even on photos others pin.",
    },
    {
      id: "archivist",
      core: true,
      ability: "crosscheck",
      name: "Archivist",
      blurb: "You keep the wall. Tie two pieces with red string: if they can't both be true, you've caught a lie. Arrange the wall, and present proof when the team is ready.",
    },
    { id: "lookout", core: false, ability: "none", name: "Lookout", blurb: "You asked around campus. People notice cars." },
    { id: "profiler", core: false, ability: "none", name: "Profiler", blurb: "You know the people in this lab, and their habits." },
  ],
  chapters: [
    {
      title: "The last message",
      intro: "Test the last message in the lab chat against the evidence.",
      story: [],
      checkpoint: {
        question: "Priya's message says she took HALO home. What proves it isn't true?",
        proves: ["detail-halo", "photo-linkedin", "device-log", "insight-message", "dock-log", "insight-dock"],
        reveal: "Priya badged out at 8:45, but HALO sat on its dock in Cabinet B until 9:13. And the message was edited on her laptop, in the lab, at 9:12.",
        replay: {
          moments: [
            { at: "8:40 PM", evidence: "lab-chat", quote: "Taking HALO home tonight to fix the battery" },
            { at: "8:45 PM", evidence: "badge-log", quote: "8:45 PM · P. Tran · out · main door" },
            { at: "8:58 PM", evidence: "detail-halo" },
            { at: "9:12 PM", evidence: "device-log", quote: "9:12 PM · Lab chat: message edited" },
            { at: "9:13 PM", evidence: "dock-log", quote: "9:13 PM · HALO lifted off dock" },
          ],
          say: "Priya was gone. HALO wasn't.",
        },
      },
      hints: [
        "Check when Priya left the building, then look at what the photos show after that.",
        "HALO is in a photo taken after Priya left. Look at the cabinet, and at the clock.",
        "HALO charges on a dock in Cabinet B, and the dock keeps a log. The Tech can search it.",
      ],
    },
    {
      title: "The visitor",
      intro: "Someone in Lab 4 edited Priya's message at 9:12. Find out whose story about tonight doesn't hold up.",
      story: [
        { kind: "narration", text: "Priya's laptop was edited in the lab at 9:12, long after she'd gone. Who was still inside?" },
        { kind: "line", who: "square", text: "Ms Voss and I left together at nine. I'd stake my reputation on it." },
        { kind: "narration", text: "The security desk has dug out tonight's visitor sheet." },
      ],
      checkpoint: {
        question: "The professor says he and Rena left together at nine. What breaks that?",
        proves: ["badge-log", "question-ozzy-round", "insight-sheet", "insight-together", "crack-squires-dean", "crack-rena-waited"],
        reveal: "The professor's badge left at 9:02, but the sheet says he signed his visitor out at 9:20. He filled it in later. So who was still in the building?",
        replay: {
          moments: [
            { at: "9:00 PM", evidence: "question-squires-left", quote: "Nine o'clock. Ms Voss and I walked out together, naturally." },
            { at: "9:02 PM", evidence: "badge-log", quote: "9:02 PM · E. Squires · out · main door" },
            { at: "9:10 PM", evidence: "question-ozzy-round", quote: "The visitor lady, alone at the Lab 4 door." },
            { at: "9:20 PM", evidence: "visitor-sheet", quote: "9:20 PM · Signed out (signed: E. Squires)" },
          ],
          say: "He left alone at 9:02. She was still inside.",
        },
      },
      hints: [
        "Compare when the professor's badge left with when he 'signed' his visitor out.",
        "The Archivist can hold the visitor sheet up against the badge log.",
      ],
    },
    {
      title: "The last clue",
      intro: "The professor left at 9:02. Someone still in the building took HALO. Decide who, and why. Then get ready to face them.",
      story: [
        { kind: "line", who: "square", text: "All right! I left her alone to take a call from the Dean. I filled in the sheet when I came back.", shocked: true },
        { kind: "narration", text: "After 9:02, two people were still near Lab 4: a visitor nobody knew, and a guard on his rounds." },
        { kind: "line", who: "circle", text: "I walk past that lab every night! Pull the lobby camera if you don't believe me.", shocked: true },
        { kind: "line", who: "rectangle", text: "I've told you everything. I drove home at nine." },
        { kind: "narration", text: "One of them did this. Pin whatever would break their story, because the board is all you'll have when you face them." },
      ],
      hints: [
        "Two people were still around after 9:02. Check where each of them was at 9:12, and where each one went.",
        "The visitor sheet has a number plate. The Tech can search it.",
        "The Tech can pull the lobby camera. Pin it, so the Photographer can look closely at whoever crosses it.",
      ],
    },
  ],
  searchNotes: [
    {
      terms: ["rena", "voss", "renavoss", "visitor", "visitors", "guest"],
      text: "No staff records. Visitors are signed in on paper at the security desk. Look for a badge number or a car.",
    },
    { terms: ["v117", "badgev117"], text: "V-117 is a day visitor's badge. Whose name is behind it? That's on the security desk's sheet." },
    { terms: ["squires", "edmund", "professor", "esquires"], text: "E. Squires: nothing logged tonight but his badge, and that's in your building log." },
    { terms: ["priya", "tran", "priyatran"], text: "P. Tran: dozens of records. Her badge is in your building log. For anything else, find out what you're after." },
    { terms: ["laptop", "laptops"], text: "Lab 4 has six laptops on its network. Find out which one matters first." },
    { terms: ["ozzy", "reyes", "guard", "patrol", "security"], text: "The guard's patrol log comes in with his incident report. Not filed yet." },
    { terms: ["camera", "cameras", "cctv", "footage", "video", "lobby"], text: "Campus security is still pulling tonight's camera footage. Try again later." },
    { terms: ["kx24rvs", "kx24", "plate", "numberplate", "anpr"], text: "Plate cameras need a reason. Where does the driver say they went?" },
    { terms: ["northgate", "northgatecapital", "investor", "investors"], text: "Northgate Capital is an outside investor. Its staff aren't in the university's systems." },
  ],
  interrogation: {
    suspect: "rectangle",
    strikes: 3,
    opening: "Am I being accused of something? How exciting. Go on, ask me anything.",
    claims: [
      { id: "invited", text: "Professor Squires invited me to see HALO before the demo." },
      {
        id: "northgate",
        text: "I'm a senior engineer at Northgate Capital.",
        lie: {
          breaks: ["kestrel-staff", "northgate-email", "detail-lanyard", "insight-employer", "crack-rena-kestrel"],
          crack: "Northgate, Kestrel… investors all look the same in the end, don't they?",
        },
      },
      {
        id: "together",
        text: "The professor was with me every single minute.",
        lie: {
          breaks: ["badge-log", "insight-sheet", "question-ozzy-round", "insight-together", "question-squires-sheet", "detail-alone", "crack-squires-dean", "crack-rena-waited"],
          crack: "Fine. He took a call from the Dean and left me waiting. Is that my fault?",
        },
      },
      { id: "priya", text: "I'd never met Priya Tran. I still haven't." },
      {
        id: "touched",
        text: "I didn't touch a single thing in that lab.",
        lie: {
          breaks: ["device-log", "chat-history", "detail-badge-clip", "detail-screen"],
          crack: "I checked something on a laptop. One laptop. Briefly.",
        },
      },
      {
        id: "coat",
        text: "I walked out with nothing but my coat.",
        lie: { breaks: ["detail-bag", "question-ozzy-bag", "cctv-lobby"], crack: "It's a tote bag. Everyone carries a tote bag." },
      },
      {
        id: "home",
        text: "And then I drove straight home.",
        lie: { breaks: ["anpr", "insight-home", "crack-rena-drive"], crack: "…I'd like to stop talking now." },
      },
    ],
    walkout: "This is harassment. I'm leaving, and Northgate's lawyers will be in touch.",
  },
  evidence: [
    // ----- Chapter 1: the last message ---------------------------------------
    {
      id: "lab-chat",
      role: "archivist",
      chapter: 1,
      access: { kind: "desk" },
      title: "Lab 4 group chat",
      body: {
        type: "chat",
        title: "Lab 4 crew",
        messages: [
          { from: "Prof. Squires", time: "6:05 PM", text: "Northgate demo at 9 tomorrow. NOBODY touches HALO." },
          { from: "Priya", time: "8:40 PM", text: "Taking HALO home tonight to fix the battery, don't panic", edited: true },
          { from: "Ozzy", time: "9:18 PM", text: "Cabinet B is open and EMPTY. Who has HALO??" },
          { from: "Prof. Squires", time: "9:25 PM", text: "Priya?! The demo is in twelve hours." },
        ],
      },
    },
    {
      id: "badge-log",
      role: "tech",
      chapter: 1,
      access: { kind: "desk" },
      title: "Building badge log",
      body: {
        type: "log",
        source: "Halden Innovation Building · badge readers",
        rows: [
          { time: "6:12 PM", text: "P. Tran · in · main door" },
          { time: "8:45 PM", text: "P. Tran · out · main door" },
          { time: "8:55 PM", text: "E. Squires + visitor V-117 · in · main door" },
          { time: "9:02 PM", text: "E. Squires · out · main door" },
          { time: "9:14 PM", text: "V-117 · out · Lab 4 door" },
          { time: "9:19 PM", text: "V-117 · out · main door" },
          { time: "9:41 PM", text: "E. Squires · in · main door" },
        ],
      },
    },
    {
      id: "statement-priya",
      role: "interviewer",
      chapter: 1,
      access: { kind: "desk" },
      title: "Priya's statement",
      body: {
        type: "statement",
        speaker: "Priya Tran",
        text: "I locked HALO in Cabinet B and left at quarter to nine. I posted that I'd LEFT it there. I never wrote 'taking it home'. Why would I steal my own project?",
      },
    },
    {
      id: "photo-linkedin",
      role: "photographer",
      chapter: 1,
      access: { kind: "desk" },
      title: "The professor's LinkedIn post",
      body: {
        type: "scene",
        caption: "Prof. Squires · posted 9:05 PM · \"Late-night demo prep with our friends at Northgate 🚀\"",
        look: "lab",
        // Painted by one-more-clue-videos/omc_cinema/case001_photos.py, which keeps the same tap areas.
        image: "/evidence/case001-linkedin.webp",
        items: [
          { kind: "area", x: 9, y: 30, w: 15, h: 12, hotspot: "halo" },
          { kind: "area", x: 66, y: 5, w: 11, h: 15, hotspot: "clock" },
          { kind: "area", x: 44, y: 51, w: 20, h: 30, hotspot: "laptop" },
          { kind: "area", x: 64, y: 28, w: 15, h: 37, hotspot: "rena" },
          { kind: "area", x: 86, y: 49, w: 14, h: 26, hotspot: "coat" },
        ],
      },
    },
    {
      id: "detail-halo",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-linkedin", hotspot: "halo" },
      title: "HALO in Cabinet B",
      body: { type: "finding", text: "HALO in Cabinet B, door open." },
    },
    {
      id: "detail-clock",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-linkedin", hotspot: "clock" },
      title: "The lab clock",
      body: { type: "finding", text: "Lab clock: 8:58." },
    },
    {
      id: "detail-laptop",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-linkedin", hotspot: "laptop" },
      title: "Priya's laptop",
      body: { type: "finding", text: "Priya's laptop: open, unlocked, the lab chat on screen." },
    },
    {
      id: "detail-rena",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-linkedin", hotspot: "rena" },
      title: "The visitor",
      body: { type: "finding", text: "The visitor, Rena Voss, right beside Priya's laptop." },
    },
    {
      id: "detail-lanyard-bird",
      role: "photographer",
      chapter: 1,
      access: { kind: "inspect", scene: "photo-linkedin", hotspot: "coat" },
      title: "A coat on the chair",
      body: { type: "finding", text: "A coat on the chair: a lanyard with a bird logo." },
    },
    {
      id: "device-log",
      role: "tech",
      chapter: 1,
      after: ["question-priya-laptop"],
      access: { kind: "search", terms: ["priya", "tran", "laptop", "priyalaptop"] },
      title: "PRIYA-LAPTOP",
      body: {
        type: "log",
        source: "University device management · PRIYA-LAPTOP",
        rows: [
          { time: "6:20 PM", text: "Logged in · Lab 4 Wi-Fi" },
          { time: "9:12 PM", text: "Lab chat: message edited" },
          { time: "9:16 PM", text: "Screen locked automatically" },
        ],
      },
    },
    {
      id: "asset-register",
      role: "tech",
      chapter: 1,
      access: { kind: "search", terms: ["halo", "prototype", "glasses", "smartglasses", "asset", "assets", "key", "sparekey"] },
      title: "Asset register: HALO",
      body: {
        type: "document",
        text: "HALO prototype (smart glasses). Kept in Cabinet B, Lab 4, on a charging dock that logs when it's taken off.\nKeys: P. Tran, E. Squires.\nSpare key: top drawer of the professor's desk.",
      },
    },
    {
      id: "dock-log",
      role: "tech",
      chapter: 1,
      access: { kind: "search", terms: ["dock", "halodock", "chargingdock", "charging", "charger", "battery", "cabinet", "cabinetb"] },
      title: "HALO's charging dock",
      body: {
        type: "log",
        source: "Lab 4 · Cabinet B · HALO charging dock",
        rows: [
          { time: "8:38 PM", text: "HALO placed on dock · charging" },
          { time: "9:13 PM", text: "HALO lifted off dock" },
        ],
      },
    },
    {
      id: "question-priya-laptop",
      role: "interviewer",
      chapter: 1,
      after: ["detail-laptop"],
      access: { kind: "interview", suspect: "Priya Tran", question: "Did you leave your laptop in the lab?" },
      title: "Priya: her laptop",
      body: { type: "statement", speaker: "Priya Tran", text: "Yes, charging on the bench. I always do. I... didn't lock it. I never lock it." },
    },
    {
      id: "question-ozzy-found",
      role: "interviewer",
      chapter: 1,
      access: { kind: "interview", suspect: "Ozzy Reyes", question: "When did you find the cabinet open?" },
      title: "Ozzy: finding the cabinet",
      body: { type: "statement", speaker: "Ozzy Reyes", text: "9:17, on my round. Door wide open, key still in the lock. I called it in straight away." },
    },
    {
      id: "question-ozzy-lab",
      role: "interviewer",
      chapter: 1,
      access: { kind: "interview", suspect: "Ozzy Reyes", question: "Did anyone go into Lab 4 after Priya left?" },
      title: "Ozzy: after Priya left",
      body: { type: "statement", speaker: "Ozzy Reyes", text: "Nobody. I walk that corridor every ten minutes. I'd have seen." },
    },
    {
      id: "crack-ozzy-match",
      role: "interviewer",
      chapter: 1,
      access: { kind: "press", suspect: "Ozzy Reyes", against: "question-ozzy-lab", breaks: ["photo-linkedin", "detail-rena"] },
      title: "Ozzy: the match",
      body: { type: "statement", speaker: "Ozzy Reyes", text: "All right. The match was on. I had my eyes on my phone till nine. I didn't see who went where." },
    },
    {
      id: "insight-message",
      role: "archivist",
      chapter: 1,
      access: { kind: "crosscheck", pair: ["lab-chat", "detail-halo"], quotes: ["Taking HALO home tonight to fix the battery", null] },
      title: "The message doesn't fit",
      body: { type: "finding", text: "Chat: Priya took HALO home. Photo: HALO in Cabinet B." },
    },
    {
      id: "insight-dock",
      role: "archivist",
      chapter: 1,
      access: { kind: "crosscheck", pair: ["lab-chat", "dock-log"], quotes: ["Taking HALO home tonight to fix the battery", "9:13 PM · HALO lifted off dock"] },
      title: "It never left",
      body: { type: "finding", text: "Chat, 8:40: Priya took HALO home. Dock: HALO lifted off at 9:13." },
    },
    {
      id: "profile-notes",
      role: "profiler",
      chapter: 1,
      access: { kind: "desk" },
      title: "Notes on the people",
      body: {
        type: "document",
        text: "Priya: three years on HALO. Sleeps in the lab some nights.\nProf. Squires: needs Northgate's money badly. Hates paperwork.\nOzzy: night guard, football on his phone.\nRena Voss: nobody had heard of her before today.",
      },
    },

    // ----- Chapter 2: the visitor ---------------------------------------------
    {
      id: "visitor-sheet",
      role: "archivist",
      chapter: 2,
      access: { kind: "desk" },
      title: "Tonight's visitor sheet",
      body: {
        type: "log",
        source: "Security desk · visitor sheet",
        rows: [
          { time: "", text: "On duty: O. Reyes, badge S-42" },
          { time: "8:55 PM", text: "Rena Voss · Northgate Capital · badge V-117" },
          { time: "", text: "Host: E. Squires · car: KX24 RVS" },
          { time: "9:20 PM", text: "Signed out (signed: E. Squires)" },
        ],
      },
    },
    {
      id: "photo-incident",
      role: "photographer",
      chapter: 2,
      access: { kind: "desk" },
      title: "Ozzy's incident photo",
      body: {
        type: "scene",
        caption: "Taken by Ozzy for the incident report · 9:20 PM",
        look: "lab",
        // Painted by one-more-clue-videos/omc_cinema/case001_photos.py, which keeps the same tap areas.
        image: "/evidence/case001-incident.webp",
        items: [
          { kind: "area", x: 1, y: 9, w: 26, h: 44, hotspot: "cabinet" },
          { kind: "area", x: 45, y: 48, w: 20, h: 24, hotspot: "screen" },
          { kind: "area", x: 61, y: 84, w: 10, h: 8, hotspot: "clip" },
        ],
      },
    },
    {
      id: "detail-cabinet",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "photo-incident", hotspot: "cabinet" },
      title: "The empty cabinet",
      body: { type: "finding", text: "Cabinet B: empty, not forced, the spare key in the lock." },
    },
    {
      id: "detail-screen",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "photo-incident", hotspot: "screen" },
      title: "The laptop screen",
      body: { type: "finding", text: "Priya's laptop: locked at 9:16 PM." },
    },
    {
      id: "detail-badge-clip",
      role: "photographer",
      chapter: 2,
      access: { kind: "inspect", scene: "photo-incident", hotspot: "clip" },
      title: "Under the bench",
      body: { type: "finding", text: "Under the bench: a visitor badge clip, V-117." },
    },
    {
      id: "chat-history",
      role: "tech",
      chapter: 2,
      after: ["detail-screen"],
      access: { kind: "search", terms: ["edit", "history", "chat", "labchat", "message"] },
      title: "Lab chat: edit history",
      body: {
        type: "log",
        source: "Lab 4 crew · message history",
        rows: [
          { time: "8:40 PM", text: "Priya: \"Leaving HALO in Cabinet B, locked. Night all\"" },
          { time: "9:12 PM", text: "Edited on PRIYA-LAPTOP (Lab 4 Wi-Fi)" },
          { time: "9:12 PM", text: "Now: \"Taking HALO home tonight to fix the battery…\"" },
        ],
      },
    },
    {
      id: "guard-tour",
      role: "tech",
      chapter: 2,
      access: { kind: "search", terms: ["ozzy", "reyes", "guard", "rounds", "patrol", "security"] },
      // Locked: the badge number is on the Archivist's visitor sheet.
      lock: { hint: "Security system. Password hint: the night guard's badge number.", answers: ["S-42"] },
      title: "Guard tour log: Ozzy",
      body: {
        type: "log",
        source: "Patrol checkpoints · O. Reyes",
        rows: [
          { time: "9:00 PM", text: "Checkpoint: lobby" },
          { time: "9:10 PM", text: "Checkpoint: Lab 4 corridor" },
          { time: "9:17 PM", text: "Checkpoint: Lab 4 · alarm raised" },
        ],
      },
    },
    {
      id: "question-squires-left",
      role: "interviewer",
      chapter: 2,
      access: { kind: "interview", suspect: "Prof. Edmund Squires", question: "When did you leave, and who with?" },
      title: "Squires: leaving",
      body: { type: "statement", speaker: "Prof. Edmund Squires", text: "Nine o'clock. Ms Voss and I walked out together, naturally. Visitors are always escorted." },
    },
    {
      id: "question-ozzy-round",
      role: "interviewer",
      chapter: 2,
      after: ["guard-tour"],
      access: { kind: "interview", suspect: "Ozzy Reyes", question: "Who did you see on your 9:10 round?" },
      title: "Ozzy: the 9:10 round",
      body: { type: "statement", speaker: "Ozzy Reyes", text: "The visitor lady, alone at the Lab 4 door. Said she was waiting for the professor." },
    },
    {
      id: "question-rena-after",
      role: "interviewer",
      chapter: 2,
      after: ["detail-badge-clip"],
      access: { kind: "interview", suspect: "Rena Voss", question: "What did you do after the demo prep?" },
      title: "Rena: after the demo prep",
      body: { type: "statement", speaker: "Rena Voss", text: "Professor Squires and I left at nine. I drove straight home." },
    },
    {
      id: "question-priya-visitor",
      role: "interviewer",
      chapter: 2,
      after: ["question-rena-after"],
      access: { kind: "interview", suspect: "Priya Tran", question: "Did you know a visitor was coming?" },
      title: "Priya: the visitor",
      body: { type: "statement", speaker: "Priya Tran", text: "The professor said Northgate's engineer was coming at nine. I'd gone by then. I never met her." },
    },
    {
      id: "insight-sheet",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["visitor-sheet", "badge-log"], quotes: ["9:20 PM · Signed out (signed: E. Squires)", "9:02 PM · E. Squires · out · main door"] },
      title: "The sign-out that can't be",
      body: { type: "finding", text: "Sheet: Squires signed Rena out at 9:20. Badge log: Squires left at 9:02." },
    },
    {
      id: "insight-together",
      role: "archivist",
      chapter: 2,
      access: { kind: "crosscheck", pair: ["question-squires-left", "question-ozzy-round"], quotes: ["Nine o'clock. Ms Voss and I walked out together, naturally.", "The visitor lady, alone at the Lab 4 door."] },
      title: "Not together after all",
      body: { type: "finding", text: "Squires: left with Rena at nine. Ozzy: Rena alone at 9:10." },
    },
    {
      id: "crack-squires-dean",
      role: "interviewer",
      chapter: 2,
      access: { kind: "press", suspect: "Prof. Edmund Squires", against: "question-squires-left", breaks: ["badge-log", "insight-sheet", "question-ozzy-round", "insight-together"] },
      title: "Squires: the Dean's call",
      body: { type: "statement", speaker: "Prof. Edmund Squires", text: "The Dean rang at nine about our funding. I stepped out to take it. Ms Voss said she'd wait in the lab." },
    },
    {
      id: "crack-rena-waited",
      role: "interviewer",
      chapter: 2,
      access: { kind: "press", suspect: "Rena Voss", against: "question-rena-after", breaks: ["badge-log", "question-ozzy-round", "insight-together", "insight-sheet", "detail-badge-clip"] },
      title: "Rena: waiting",
      body: { type: "statement", speaker: "Rena Voss", text: "Nine, quarter past, who's counting? The professor told me to wait, so I waited. Then I drove home." },
    },
    {
      id: "car-park-message",
      role: "lookout",
      chapter: 2,
      access: { kind: "desk" },
      title: "The car park attendant",
      body: {
        type: "chat",
        title: "North Gate car park",
        messages: [{ from: "Dev (attendant)", time: "9:40 PM", text: "Silver hatchback left in a real hurry about 9:21. Lights off till the barrier." }],
      },
    },

    // ----- Chapter 3: the last clue -------------------------------------------
    {
      // The Tech pulls it (Ozzy names it in the chapter's story) and pins it; only the Photographer can look into it.
      id: "cctv-lobby",
      role: "tech",
      chapter: 3,
      access: { kind: "search", terms: ["lobby", "lobbycamera", "lobbycctv", "camera", "cameras", "cctv", "footage", "video"] },
      title: "Lobby camera",
      body: {
        type: "scene",
        caption: "Halden Innovation Building · lobby camera 2",
        look: "cctv",
        // Painted by one-more-clue-videos/omc_cinema/case001_photos.py, which keeps the same tap areas.
        image: "/evidence/case001-lobby.webp",
        items: [
          { kind: "area", x: 32, y: 36, w: 16, h: 30, hotspot: "rena" },
          { kind: "area", x: 33, y: 66, w: 13, h: 15, hotspot: "bag" },
          { kind: "area", x: 47, y: 71, w: 8, h: 13, hotspot: "lanyard" },
        ],
      },
    },
    {
      id: "detail-alone",
      role: "photographer",
      chapter: 3,
      access: { kind: "inspect", scene: "cctv-lobby", hotspot: "rena" },
      title: "Leaving alone",
      body: { type: "finding", text: "Lobby, 9:19: Rena Voss, alone." },
    },
    {
      id: "detail-bag",
      role: "photographer",
      chapter: 3,
      access: { kind: "inspect", scene: "cctv-lobby", hotspot: "bag" },
      title: "The tote bag",
      body: { type: "finding", text: "A tote bag held in both arms, something boxy inside." },
    },
    {
      id: "detail-lanyard",
      role: "photographer",
      chapter: 3,
      access: { kind: "inspect", scene: "cctv-lobby", hotspot: "lanyard" },
      title: "The lanyard",
      body: { type: "finding", text: "Her lanyard: a bird logo and KESTREL." },
    },
    {
      id: "anpr",
      role: "tech",
      chapter: 3,
      after: ["question-rena-after"],
      access: { kind: "search", terms: ["kx24rvs", "kx24", "plate", "anpr", "car", "numberplate"] },
      title: "Number plate KX24 RVS",
      body: {
        type: "log",
        source: "City number-plate cameras · KX24 RVS",
        rows: [
          { time: "9:21 PM", text: "Exit · Halden campus, North Gate" },
          { time: "9:48 PM", text: "Entry · Kestrel Dynamics HQ car park" },
        ],
      },
    },
    {
      id: "kestrel-staff",
      role: "tech",
      chapter: 3,
      after: ["detail-lanyard"],
      access: { kind: "search", terms: ["kestrel", "kestreldynamics"] },
      title: "Kestrel Dynamics",
      body: {
        type: "document",
        text: "Kestrel Dynamics: smart-glasses start-up, Halden's biggest rival.\nTeam page: Rena Voss, Senior Engineer (joined March).\nNews: 'Kestrel promises glasses launch within the year.'",
      },
    },
    {
      id: "northgate-email",
      role: "archivist",
      chapter: 3,
      access: { kind: "desk" },
      title: "Email from Northgate Capital",
      body: {
        type: "chat",
        title: "Inbox · Prof. Squires",
        messages: [
          {
            from: "Northgate Capital",
            time: "10:52 PM",
            text: "Professor, we don't have an engineer called Rena Voss. Our technical visit is next Tuesday. Is everything all right?",
          },
        ],
      },
    },
    {
      id: "question-rena-employer",
      role: "interviewer",
      chapter: 3,
      after: ["kestrel-staff"],
      access: { kind: "interview", suspect: "Rena Voss", question: "Who do you really work for?" },
      title: "Rena: her employer",
      body: { type: "statement", speaker: "Rena Voss", text: "Northgate Capital. As I've said. Several times." },
    },
    {
      id: "question-squires-sheet",
      role: "interviewer",
      chapter: 3,
      access: { kind: "interview", suspect: "Prof. Edmund Squires", question: "Why did you sign her out at 9:20?" },
      title: "Squires: the visitor sheet",
      body: {
        type: "statement",
        speaker: "Prof. Edmund Squires",
        text: "I filled it in when I came back at 9:41. The Dean called about our funding and I... left her alone. Against the rules, I know.",
      },
    },
    {
      id: "question-ozzy-bag",
      role: "interviewer",
      chapter: 3,
      after: ["detail-bag"],
      access: { kind: "interview", suspect: "Ozzy Reyes", question: "Did the visitor carry anything out?" },
      title: "Ozzy: the bag",
      body: { type: "statement", speaker: "Ozzy Reyes", text: "A big tote bag. Held it like a baby. Didn't think anything of it at the time." },
    },
    {
      id: "insight-employer",
      role: "archivist",
      chapter: 3,
      access: { kind: "crosscheck", pair: ["question-rena-employer", "kestrel-staff"], quotes: ["Northgate Capital.", "Team page: Rena Voss, Senior Engineer (joined March)."] },
      title: "Northgate? No, Kestrel",
      body: { type: "finding", text: "Rena: works for Northgate. Kestrel: Rena Voss, Senior Engineer." },
    },
    {
      id: "crack-rena-kestrel",
      role: "interviewer",
      chapter: 3,
      access: { kind: "press", suspect: "Rena Voss", against: "question-rena-employer", breaks: ["kestrel-staff", "detail-lanyard", "northgate-email", "insight-employer"] },
      title: "Rena: Kestrel",
      body: { type: "statement", speaker: "Rena Voss", text: "Fine. I joined Kestrel in March. Northgate asked me to look at HALO as a favour. That's all this was." },
    },
    {
      id: "crack-rena-drive",
      role: "interviewer",
      chapter: 3,
      access: { kind: "press", suspect: "Rena Voss", against: "question-rena-after", breaks: ["anpr", "insight-home"] },
      title: "Rena: the drive",
      body: { type: "statement", speaker: "Rena Voss", text: "I stopped somewhere on the way. Is that a crime now?" },
    },
    {
      id: "insight-home",
      role: "archivist",
      chapter: 3,
      access: { kind: "crosscheck", pair: ["question-rena-after", "anpr"], quotes: ["I drove straight home.", "9:48 PM · Entry · Kestrel Dynamics HQ car park"] },
      title: "Not home",
      body: { type: "finding", text: "Rena: drove straight home. Her plate: Kestrel HQ at 9:48." },
    },
  ],
  solution: {
    culprit: "rectangle",
    motives: [
      { id: "rival", label: "She was stealing HALO for a rival company" },
      { id: "revenge", label: "Revenge on Professor Squires over a deal" },
      { id: "frame", label: "To get Priya thrown out and take her place" },
      { id: "test", label: "To test the lab's security for the investors" },
    ],
    motive: "rival",
    keyEvidence: [
      "anpr",
      "kestrel-staff",
      "northgate-email",
      "insight-employer",
      "insight-home",
      "detail-lanyard",
      "detail-bag",
      "detail-badge-clip",
      "insight-together",
      "insight-sheet",
      "question-ozzy-round",
      "chat-history",
      "cctv-lobby",
    ],
    explanation:
      "Rena Voss wasn't Northgate's engineer: she works for Kestrel Dynamics, Halden's rival. Professor Squires left her alone in Lab 4 at 9:02. At 9:12 she used Priya's unlocked laptop to edit Priya's message so everyone would chase Priya, took HALO with the spare key, and carried it out in a tote bag at 9:19. By 9:48 her car was at Kestrel's HQ. The professor lied only to hide that he'd left a visitor alone.",
    timeline: [
      { time: "8:40 PM", text: "Priya posts: \"Leaving HALO in Cabinet B, locked.\"" },
      { time: "8:45 PM", text: "Priya leaves her laptop charging, unlocked, and badges out." },
      { time: "8:55 PM", text: "Professor Squires signs in Rena Voss as Northgate's engineer." },
      { time: "8:58 PM", text: "Squires takes a photo for LinkedIn. HALO is in the cabinet." },
      { time: "9:02 PM", text: "The Dean calls. Squires leaves Rena alone in Lab 4." },
      { time: "9:10 PM", text: "Ozzy sees Rena waiting at the lab door. She says she's waiting for the professor." },
      { time: "9:12 PM", text: "Rena edits Priya's message on Priya's laptop, then opens Cabinet B with the spare key." },
      { time: "9:13 PM", text: "HALO comes off its charging dock." },
      { time: "9:17 PM", text: "Ozzy finds Cabinet B empty and raises the alarm." },
      { time: "9:19 PM", text: "Rena walks out through the lobby with a heavy tote bag." },
      { time: "9:41 PM", text: "Squires badges back in and fills in the visitor sheet as if he'd stayed." },
      { time: "9:48 PM", text: "Rena's car pulls into Kestrel Dynamics' car park." },
    ],
    confession: [
      { kind: "line", who: "rectangle", text: "Kestrel was paying three times what Northgate ever would have." },
      { kind: "line", who: "rectangle", text: "Priya left her laptop unlocked. One edit, and you'd all chase her instead of me." },
      { kind: "line", who: "triangle", text: "Three years of my life. In a tote bag." },
      { kind: "line", who: "square", text: "I am... going to need a new visitor policy." },
    ],
  },
};
