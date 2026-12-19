/**
 * The case format and the room state. A case is pure data: chapters with a
 * checkpoint question each, roles with an ability each, evidence that is
 * either handed out or has to be found, and the solution. The engine
 * (engine.ts) runs any case written in this format. See docs/case-system.md.
 */

// ---------------------------------------------------------------------------
// Case files

export type CaseSuspect = {
  id: string;
  name: string;
  /** Who they are in this case, e.g. "Lab director". */
  role?: string;
  /** One line shown on the suspect card. */
  blurb: string;
  /** Optional art key, e.g. a SuspectId from src/data/suspects.ts. */
  art?: string;
  /** Recolours the house character for this case (a hue rotation in degrees). Ignored when the suspect has a `look`. */
  tint?: number;
  /** Their own drawn character (a key in src/lib/cast-art.ts), with its own clothes, hair and five expressions. */
  look?: string;
};

/** A case's look, sound and weather. See src/components/game/themes.ts. */
export type ThemeId = "noir" | "radio" | "bistro" | "frost";

/**
 * One pop-up moment in a story sequence. Cases tell their story in short
 * beats (the briefing, each chapter opening, the culprit's confession)
 * instead of paragraphs. Keep each one to a sentence or two.
 */
export type Beat =
  /** A big stamped title card. */
  | { kind: "title"; text: string; sub?: string }
  /** The narrator, in a caption box. */
  | { kind: "narration"; text: string }
  /** A text message popping up on a phone. */
  | { kind: "message"; from: string; time?: string; text: string; edited?: boolean }
  /** A character speaking. `who` is a suspect id (shown with their portrait) or any name. */
  | { kind: "line"; who: string; text: string; shocked?: boolean }
  /** A full-screen moment: the lights going out, radio static, a camera flash, candles guttering. */
  | { kind: "effect"; effect: "blackout" | "static" | "flash" | "candles"; text?: string };

/**
 * What a role can do besides reading its own evidence:
 * - search: type a name, time or place to pull matching records
 * - interview: spend the team's limited questions on suspects and witnesses
 * - inspect: tap scenes (photos, camera stills) to find hidden details
 * - crosscheck: hold two pieces of evidence up against each other to expose a contradiction
 * - none: evidence only (extra roles)
 */
export type Ability = "search" | "interview" | "inspect" | "crosscheck" | "none";

export type CaseRole = {
  id: string;
  name: string;
  /** Who this role is, shown to the player who holds it. */
  blurb: string;
  ability: Ability;
  /**
   * Core roles are always in play: their evidence and ability are needed to
   * solve the case. Extra roles only join with more players, so their evidence
   * must be bonus corroboration, never the only route to the answer.
   */
  core: boolean;
};

export type ChatMessage = { from: string; time: string; text: string; edited?: boolean };
export type LogRow = { time: string; text: string };

export type SceneLook = "cafe" | "street" | "cctv" | "lab" | "office" | "kitchen" | "snow";

/** Positions and sizes are percentages of the scene frame (4:3). */
type Place = { x: number; y: number; hotspot?: string };
export type SceneItem =
  | (Place & { kind: "art"; art: string; w: number; rotate?: number; flip?: boolean; shocked?: boolean })
  | (Place & { kind: "box"; w: number; h: number; color: string; radius?: number; text?: string; textColor?: string })
  | (Place & { kind: "label"; text: string; style: "clock" | "sign" | "note" | "stamp"; rotate?: number })
  /** An invisible tap area over a painted scene: the clue itself is in the image. */
  | (Place & { kind: "area"; w: number; h: number; hotspot: string });

/** What a moment on a recording sounds like; the tape player synthesises each one. */
export type TapeSound = "speech" | "music" | "jingle" | "static" | "click" | "creak" | "breath" | "beep" | "door" | "silence";
export type TapeSegment = { at: string; text: string; sound: TapeSound };

/** One frame of camera footage: a timestamp and a scene drawn like any other. `image` is a painted 4:3 frame. */
export type FootageFrame = { time: string; items: SceneItem[]; image?: string };

export type EvidenceBody =
  | { type: "statement"; speaker: string; text: string }
  | { type: "chat"; title: string; messages: ChatMessage[] }
  | { type: "log"; source: string; rows: LogRow[] }
  | { type: "document"; text: string }
  /** A photo. `dark` scenes can only be searched with a flashlight. `image` is a painted 4:3 picture, read with a magnifier. */
  | { type: "scene"; caption: string; look: SceneLook; items: SceneItem[]; dark?: boolean; image?: string }
  /** Camera footage: frames you scrub through. Hotspots in any frame can be inspected. */
  | { type: "footage"; caption: string; look: SceneLook; frames: FootageFrame[] }
  /** An audio recording, played back with captions and synthesised sounds. */
  | { type: "recording"; caption: string; segments: TapeSegment[] }
  /** A detail found by inspecting a scene, or a contradiction found by cross-checking. */
  | { type: "finding"; text: string };

/** How a piece of evidence reaches the players. */
export type Access =
  /** Handed to the role's holder when its chapter opens. */
  | { kind: "desk" }
  /** Found when the role's holder searches for one of these terms. */
  | { kind: "search"; terms: string[] }
  /** One of the Interviewer's questions; the evidence is the answer. */
  | { kind: "interview"; suspect: string; question: string }
  /** A hidden detail: a hotspot inside a scene. */
  | { kind: "inspect"; scene: string; hotspot: string }
  /**
   * A contradiction between two pieces of evidence. `quotes` picks what the slip shows of each side,
   * so the two pieces speak for themselves: words taken exactly from that piece, or `null` for a
   * side that is a picture (a photo find or a photo), which shows the picture instead.
   */
  | { kind: "crosscheck"; pair: [string, string]; quotes?: [string | null, string | null] }
  /**
   * A crack: the Interviewer shows a suspect something from the board that breaks what they said
   * (`against`, one of their statements), and they give part of their story up. The evidence is
   * what they say when they crack. `suspect` is the name their questions use.
   */
  | { kind: "press"; suspect: string; against: string; breaks: string[] };

export type CaseEvidence = {
  /** Evidence that has to be found first. Until then this stays hidden, so one player's find opens another's next move. */
  after?: string[];
  /** Like `after`, but any one of these opens it: two different finds that both point here. */
  afterAny?: string[];
  /**
   * A record the Tech finds locked. Until someone types one of `answers`, it opens nothing, proves
   * nothing and shows only its title and `hint`. The password must be in another role's evidence.
   */
  lock?: { hint: string; answers: string[] };
  id: string;
  /** The role this evidence belongs to: its holder can see it once it's available. */
  role: string;
  /** The chapter (1-based) from which it exists. */
  chapter: number;
  title: string;
  body: EvidenceBody;
  access: Access;
};

export type Chapter = {
  title: string;
  /** One line on what this chapter is about, shown while it's open. */
  intro: string;
  /** Plays when the chapter opens (after the first, which opens with the case story). */
  story: Beat[];
  /**
   * Presenting pinned proof of it opens the next chapter. `proves` lists every piece that really does. The last chapter has none: it ends with the final report.
   * `reveal` says what the proof showed. With a `replay`, the answer plays as the night instead of a paragraph: its moments drop onto a timeline in
   * order, the piece the team presented is stamped, and `say` closes it in one short line. A moment shows words taken exactly from its piece (`quote`),
   * or, without one, the piece's picture. Only use pieces the `reveal` already tells, since everyone sees them.
   */
  checkpoint?: { question: string; proves: string[]; reveal: string; replay?: { moments: ReplayStep[]; say?: string } };
  hints: string[];
};

/** One moment of a checkpoint's replay: when it happened, the piece that shows it, and what to quote from it (or nothing, for a picture). */
export type ReplayStep = { at: string; evidence: string; quote?: string };

/** One thing a suspect says under interrogation. A lie names the pinned evidence that breaks it. */
export type InterrogationClaim = { id: string; text: string; lie?: { breaks: string[]; crack: string } };

/**
 * A suspect's story, told claim by claim. Only the Interviewer hears the
 * claims and reads them out; anyone can call a lie by presenting a piece of
 * pinned evidence. Break every lie and the suspect confesses; make too many
 * wrong calls and they walk out.
 */
export type Interrogation = {
  /** Suspect id: always the culprit, because only the right accusation opens it. */
  suspect: string;
  /** Wrong calls allowed before the suspect walks out. */
  strikes: number;
  /** Their first words when the team confronts them. */
  opening: string;
  claims: InterrogationClaim[];
  /** What the suspect says as they walk out. */
  walkout: string;
};

/**
 * The map of the night: the place as a plan of rooms, and where each piece of evidence puts someone (or
 * something) and when. The Archivist slides through the night and watches everyone move. When two pieces put
 * the same person in two places at once and those two pieces are a contradiction the case has (a crosscheck),
 * the map draws the clash, and tying it is the same as tying those two pieces on the wall.
 */
export type NightMap = {
  /** When the slider starts and ends, written the way the case writes times. */
  from: string;
  to: string;
  /** How many minutes either side of its minute a moment (a sighting with no `until`) stays on the map: 5 if left out. */
  moment?: number;
  /**
   * Rooms on a plan 100 wide and `height` tall, with a small `note` (what's in there). `outdoor` is open air on the
   * plan (a car park); `away` is somewhere off it entirely (gone home, across town), drawn as its own dashed card.
   */
  height: number;
  rooms: { id: string; name: string; x: number; y: number; w: number; h: number; outdoor?: boolean; away?: boolean; note?: string }[];
  /** Things that move about the night like people do (a stolen prototype, a missing ring), besides the suspects, each with a small picture. */
  things?: { id: string; name: string; icon?: ThingIcon }[];
  sightings: Sighting[];
};

/** How a thing looks on the map of the night. */
export type ThingIcon = "glasses" | "mask" | "envelope" | "plate" | "gold-plate" | "bottle" | "gem" | "card";

/**
 * Where one piece of evidence puts a suspect (by id) or a thing, from `at` until `until` (a moment if left out).
 * `says` is someone's story (drawn as an outline); a record, a camera or a witness counts as seen (solid).
 */
export type Sighting = { evidence: string; who: string; room: string; at: string; until?: string; says?: boolean };

/**
 * The case's building for the world game (docs/world-overhaul.md, and "The world" in docs/case-system.md):
 * a flat 2D cutaway, painted as one plate, with rooms, the ways between them, the spots people tap and where
 * everyone waits. Units are centimetres: x runs left to right, z runs up from the ground floor.
 */
export type CaseWorld = {
  /**
   * The painted art. `layers` are the plate's tiles, files in src/assets/world/<case id>/, left to right, and
   * `tiles` where each sits on the plate, in px (each no wider than 4096, the widest texture every phone holds).
   * `extent` is the world the plate covers, and `size` its pixels, which must be `extent` times `pxPerCm`.
   */
  plate: { layers: string[]; tiles: { x: number; w: number }[]; extent: WorldBox; pxPerCm: number; size: { w: number; h: number } };
  /** Where each floor's floor is: people in a room on it stand at `z`. */
  floors: { id: string; name: string; z: number }[];
  /**
   * Every room of the map of the night, plus any the world adds (a room where nothing happened can still hold a
   * side job). Ids match `nightMap.rooms`. Rooms in the building have a floor and a box; `away` rooms (gone home,
   * across town) are off the plate and have neither.
   */
  rooms: WorldRoomSpec[];
  /** The ways between rooms, both directions. `path` is the walk, from inside `from` to inside `to`. */
  links: { from: string; to: string; kind: "door" | "stairs" | "lift" | "gate"; path: [number, number][] }[];
  /**
   * The things people tap, each with a short `name` ("Priya's laptop") for screen readers. `evidence` is what opens there (every record in the case has a spot, unless it's in
   * `elsewhere`), and `roles` who can open it, which has to include the role each piece belongs to.
   * A `view` is where a photo or a camera looks from; a `sidejob` is where a side job starts.
   */
  spots: { id: string; name: string; room: string; x: number; z: number; kind: "object" | "device" | "view" | "sidejob"; evidence?: string[]; roles?: string[] }[];
  /** Records that aren't anywhere in the building (a web page, an email), each with where it is instead. */
  elsewhere?: Record<string, string>;
  /** Where each suspect waits now, by suspect id: their feet at (x, z). */
  people: Record<string, { room: string; x: number; z: number; mood: WorldMood }>;
  /** Short games that help a bit (never a clue). A `sore-spot` win is that suspect's sore spot. `event` jobs fire at a story beat for the whole team. */
  sideJobs: { id: string; game: string; spot: string; help: "coffee" | "lightbulb" | "sore-spot"; suspect?: string; event?: boolean }[];
  /**
   * The topic that makes each suspect uneasy, innocent ones too, so it never singles anyone out. `about` is the
   * evidence the topic comes from: nothing in the world may hint at what isn't in the case file.
   */
  soreSpots: Record<string, { topic: string; about: string[] }>;
  /**
   * Non-clue things in the rooms that players can inspect in passing for a one-line observation ("Poor fern. Nobody's
   * watered it all week."). Safe in the browser: nothing here is evidence or hints at the culprit.
   */
  looks?: WorldLook[];
  /** The weather, the time on the clocks, and each room's lights. */
  ambience: { weather: "clear" | "rain" | "snow" | "storm"; time: string; lights: Record<string, "on" | "dim" | "off"> };
};

/** A painted prop in a room with a short flavour remark when inspected up close. */
export type WorldLook = { id: string; name: string; room: string; x: number; z: number; line: string };

/** A box in world cm. */
export type WorldBox = { x0: number; x1: number; z0: number; z1: number };

export type WorldRoomSpec = { id: string; name: string; kind: "inside" | "outside" | "away"; floor?: string; box?: WorldBox };

/** The five moods every case character is drawn in (src/lib/cast-art.ts). */
export type WorldMood = "idle" | "nervous" | "smug" | "shocked" | "cracked";

/**
 * The story's clock: the night the team has to solve the case in. Wrong
 * answers, questions and wasted moves each spend some of it (see clock.ts),
 * and when it runs out the case is lost.
 */
export type Deadline = {
  /** What's coming, e.g. "The investors arrive at 9:00 AM". */
  what: string;
  /** The story time when the investigation starts, written the way the case writes times: "12:00 AM", "10:15 PM", "23:30". */
  start: string;
  /** When the night runs out. */
  end: string;
  /** How it ends when time runs out. */
  lost: string;
};

export type CaseFile = {
  id: string;
  /** Shown as the case number, e.g. "Case 001". */
  code: string;
  title: string;
  tagline: string;
  /** The case's look, music and weather; noir if left out. */
  theme?: ThemeId;
  minPlayers: number;
  maxPlayers: number;
  /** The briefing as one short paragraph, kept on the case file for reference. */
  briefing: string;
  /** The briefing as it's first told: a few pop-up beats. */
  story: Beat[];
  suspects: CaseSuspect[];
  /** Core roles first, then extras in the order they join. */
  roles: CaseRole[];
  chapters: Chapter[];
  /**
   * What the records terminal says when a search finds nothing but the Tech was on to something:
   * "visitors are signed in on paper at the security desk". It sends them to a teammate rather than
   * leaving a blank. Matched like search terms; a real record always wins.
   */
  searchNotes?: { terms: string[]; text: string }[];
  /** The ending: name the culprit and they're confronted, their lies broken with pinned evidence. Without one, a report closes the case. */
  interrogation?: Interrogation;
  deadline?: Deadline;
  /** The map of the night, for the Archivist. Without one the wall is their only view. */
  nightMap?: NightMap;
  /** The painted building for the world game. Without one the case only plays on the classic screens. */
  world?: CaseWorld;
  /**
   * The opening film, played to everyone when the case starts. Without one, the story beats play instead.
   * `video` is the tall cut, for phones. `wide` is the same film shot 16:9, for screens wider than they are tall.
   */
  cinematic?: { video: string; poster?: string; wide?: { video: string; poster?: string } };
  evidence: CaseEvidence[];
  solution: {
    culprit: string;
    motives: { id: string; label: string }[];
    motive: string;
    /** Proof that counts: a final report earns its evidence star if both picks are in here. */
    keyEvidence: string[];
    explanation: string;
    timeline: LogRow[];
    /** The culprit's last words, played at the reveal. */
    confession: Beat[];
  };
};

// ---------------------------------------------------------------------------
// Rooms

export type Mode = "together" | "remote";
export type Phase = "lobby" | "briefing" | "investigation" | "reveal";

export type Player = {
  /** Public id, shown to other players. */
  id: string;
  /** Secret that proves who this player is. Never sent to other players. */
  token: string;
  name: string;
  roles: string[];
  joinedAt: number;
  left: boolean;
  /** A computer player, for testing (see bots.ts). */
  bot?: boolean;
  /** The lobby seat they picked (0-based, row A). Without one they get the first free seat. */
  seat?: number;
};

/** A quick reaction thrown from a lobby seat while everyone waits. */
export type CheerKind = "popcorn" | "shh" | "ooh";
export type Cheer = { id: string; by: string; kind: CheerKind; at: number };

export type FinalReport = { suspectId: string; motiveId: string; evidenceIds: string[] };

/** A group decision: every one needs a majority. */
export type ProposalKind = "answer" | "final" | "hint" | "giveUp";

export type Proposal = {
  id: string;
  kind: ProposalKind;
  /** The pinned proof presented, for "answer". */
  evidenceId?: string;
  /** For "final". */
  report?: FinalReport;
  by: string;
  at: number;
  votes: Record<string, "yes" | "no">;
};

export type DecidedProposal = Omit<Proposal, "votes"> & { passed: boolean; decidedAt: number; correct?: boolean };

export type Pin = { evidenceId: string; by: string; at: number };
export type Discovery = { by: string; at: number };
/** `waits`: nothing came back, but only because the matching record is still waiting on a lead. */
export type Search = { id: string; by: string; query: string; hit: string | null; note?: string; waits?: boolean; at: number };
/** Something the Interviewer put in front of a suspect, and whether it cracked them. */
export type Show = { id: string; by: string; suspect: string; evidenceId: string; crack: string | null; time: number };
/** One press of the Photographer's shutter: where the frame was, and the detail it caught (or nothing). */
export type Shot = { id: string; by: string; scene: string; frame: { x: number; y: number; w: number; h: number }; at?: number; hit: string | null; time: number };
export type ChatLine = { id: string; playerId: string; text: string; at: number };

export type ActivityKind = "found" | "miss" | "pin" | "unpin" | "chapter" | "wrong" | "hint" | "join" | "leave" | "lie" | "lead" | "objection" | "clock" | "spotlight" | "crack" | "locked" | "access" | "mark" | "help";
/** `who`: the suspect it's about (a question, a crack, a shrug), by id, so the world can show them react. */
export type Activity = { id: string; at: number; kind: ActivityKind; playerId?: string; text: string; evidenceId?: string; who?: string };

export type Score = { stars: number; culprit: boolean; motive: boolean; evidence: boolean; sharp: boolean };
export type Outcome = { kind: "solved" | "wrong" | "gaveUp" | "tooLate" | "walkedOut"; report?: FinalReport; score: Score; at: number };

export type RoomState = {
  code: string;
  caseId: string;
  mode: Mode;
  hostId: string;
  phase: Phase;
  /** Bumped on every change; storage uses it to reject conflicting writes. */
  version: number;
  createdAt: number;
  startedAt?: number;
  players: Player[];
  /** Players who finished reading the briefing. */
  ready: string[];
  /** The open chapter, 1-based. */
  chapter: number;
  /** Evidence that had to be found (not handed out), and who found it. */
  found: Record<string, Discovery>;
  pins: Pin[];
  questionsUsed: number;
  searches: Search[];
  /** The Photographer's shots (missing in rooms made before the camera). */
  shots?: Shot[];
  /** What the Interviewer has shown suspects (missing in rooms made before the interrogation room). */
  shows?: Show[];
  /** Records the Tech has found but not unlocked yet, and who found them. They count as found only once unlocked. */
  locked?: Record<string, { by: string; at: number }>;
  /** Passwords tried on locked records, and whether they worked. */
  tries?: { id: string; by: string; evidenceId: string; ok: boolean; time: number }[];
  /** Cross-checks that found nothing, so nobody repeats them. */
  checked: string[];
  /** Minutes of the story's night spent so far (missing in rooms made before the clock: see clock.ts). */
  clockSpent?: number;
  /** The last piece someone pushed onto every phone. */
  spotlight?: Spotlight;
  /** Where the Archivist has put each pinned piece on the wall, in percent of the wall (missing pieces sit in the default grid). */
  wall?: Record<string, { x: number; y: number }>;
  /** The one line of each piece someone has highlighted for the team, as an index into its lines (see lines.ts). */
  marks?: Record<string, { line: number; by: string; at: number }>;
  /** The piece each checkpoint was proved with, and who presented it, by chapter number (missing in rooms made before it). */
  proofs?: Record<number, { evidenceId: string; by: string }>;
  /** The confrontation, once the team has named the right person. */
  interrogation?: InterrogationState;
  /** The report that named them, held until the confrontation ends. */
  accusation?: FinalReport;
  chat: ChatLine[];
  /** The latest lobby reactions (missing in rooms made before them). */
  cheers?: Cheer[];
  activity: Activity[];
  hintsUsed: number;
  /** Hints opened in each chapter, by chapter number. */
  hintsOpen: Record<number, number>;
  wrongAnswers: number;
  proposal: Proposal | null;
  decided: DecidedProposal[];
  outcome: Outcome | null;
  /** When a bot last made a move, so they act at a human pace. */
  botMovedAt?: number;
  /**
   * Opens in the walkable world on the hidden route (/r/<code>/world) as well as the classic screens.
   * Only set for rooms made from /world/<caseId>; missing means a classic room. See docs/world-overhaul.md.
   */
  world?: true;
  /**
   * Where each player's detective last stood in the world, by player id (W3.3): saved when they walk into a new room,
   * so a phone that joins late, or loses the live channel, can still draw them in the right place.
   */
  places?: Record<string, { room: string; x: number; at: number }>;
  /** The team's helps from side jobs (W6): cups of coffee in hand, rooms lit by a Lightbulb (per chapter), sore spots won. */
  helps?: { coffee: number; lit: { room: string; chapter: number }[]; sore: string[] };
  /** Side jobs done, keyed "<chapter>:<job id>": who did it and how well (1–3 stars). */
  jobs?: Record<string, { job: string; by: string; at: number; stars: number; chapter: number }>;
  /** A team event running now (Lights out): when it ends, and who has done their part. */
  event?: { job: string; at: number; endsAt: number; flipped: string[] };
  /** Team events that have already fired, once each. */
  events?: string[];
};

export type InterrogationState = {
  /** The claim the suspect is on, as an index into the case's claims. */
  claim: number;
  /** Claim ids whose lies have been broken. */
  broken: string[];
  strikes: number;
  over?: "confessed" | "walkedOut";
  /** A lie called but not settled yet: the rest of the team can still object. */
  call?: LieCall;
};

export type LieCall = { id: string; by: string; evidenceId: string; at: number };

/** A piece of evidence shown on every phone for a moment, so a team playing apart can all look at once. */
export type Spotlight = { id: string; by: string; evidenceId: string; at: number };

/** One find in the chain shown at the reveal, and who made it. */
export type ChainStep = { id: string; title: string; by: string; source: Access["kind"] };

export type Action =
  | { type: "setMode"; mode: Mode }
  /** In the lobby: change your own detective name. */
  | { type: "rename"; name: string }
  /** In the lobby: move to a free seat (0-based). */
  | { type: "sit"; seat: number }
  /** In the lobby: throw a reaction from your seat. */
  | { type: "cheer"; kind: CheerKind }
  | { type: "start" }
  | { type: "ready" }
  | { type: "search"; query: string }
  /** The world only: the Tech pulls the records at a spot in the building (a laptop, a badge reader, a cabinet). */
  | { type: "probe"; spot: string }
  | { type: "ask"; evidenceId: string }
  /** Kept for one release so phones still on the old page keep working: the camera's `shoot` replaced it. */
  | { type: "inspect"; scene: string; hotspot: string }
  /** The Photographer's shutter: a frame on a picture (in percent of it), and for footage, which frame of the tape. */
  | { type: "shoot"; scene: string; frame: { x: number; y: number; w: number; h: number }; at?: number }
  | { type: "crosscheck"; a: string; b: string }
  /** Interrogation: move the suspect on to their next (or previous) claim. */
  | { type: "press"; step: 1 | -1 }
  /** Interrogation: call the current claim a lie, presenting a pinned piece of evidence. */
  | { type: "callLie"; evidenceId: string }
  /** Interrogation: stop a called lie before it lands, or take back your own. */
  | { type: "object"; callId: string }
  /** Interrogation: nobody objected in time, so the call lands. */
  | { type: "settleLie"; callId: string }
  /** The Interviewer puts something from the board in front of a suspect. */
  | { type: "show"; suspect: string; evidenceId: string }
  /** The Tech tries a password on a locked record. */
  | { type: "unlock"; evidenceId: string; password: string }
  /** Show a piece of evidence on every phone for a moment. */
  | { type: "spotlight"; evidenceId: string }
  /** Highlight one line of a piece for everyone who can read it (see lines.ts); `null` clears it. */
  | { type: "mark"; evidenceId: string; line: number | null }
  /** The Archivist moves a pinned piece on the wall (x and y in percent of the wall). */
  | { type: "arrange"; evidenceId: string; x: number; y: number }
  | { type: "pin"; evidenceId: string }
  | { type: "unpin"; evidenceId: string }
  | { type: "chat"; text: string }
  /** The world only: a side job finished, with how well it went (1–3 stars; there's no failing). */
  | { type: "sideJob"; job: string; stars: number }
  /** The world only: my part of a team event (flip my fuse in Lights out). */
  | { type: "flipFuse" }
  /** The world only: my detective walked into a new room and stands at x (cm). Saved, never scored. */
  | { type: "move"; room: string; x: number }
  | { type: "propose"; kind: ProposalKind; evidenceId?: string; report?: FinalReport }
  | { type: "vote"; proposalId: string; vote: "yes" | "no" }
  | { type: "withdraw"; proposalId: string }
  | { type: "leave" }
  | { type: "kick"; playerId: string }
  /** Test builds only; handled by the room service, not the engine. */
  | { type: "addBot" };
