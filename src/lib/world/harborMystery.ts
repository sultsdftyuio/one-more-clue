/**
 * Endless Harbor Crime Simulator — 100% pure, deterministic, art-agnostic mystery generator.
 *
 * Every night seed generates a complete, generous, picture-led mystery across the 4 Harbor buildings:
 *   - 1 target building & stolen/sabotaged object (never owned by the culprit, guaranteeing a cross-building trail!)
 *   - 1 culprit + 3 innocent locals (with visual witness tips & truthful alibis)
 *   - Real ground-truth timeline (11:00 PM -> 11:40 PM, crime at 11:20 PM) driving live Phaser Rewind ghosts
 *   - 5 picture-led physical clues placed across the 4 buildings + rainy alleys/pier
 *   - 2 generous lie-breaking confrontation challenges (with helpful hints if missed)
 *   - Dynamic Opening Intro & "How They Did It" Replay shot scripts for `WorldCinematic`
 *
 * Pure TypeScript (zero React/Phaser imports) so `node --test` verifies every seed thoroughly.
 */
import type { RewindSighting } from "./rewind.ts";

export type HarborSuspectId = "marco" | "arthur" | "nora" | "clara";

export type HarborBuildingId = "radio" | "halden" | "bakery" | "antiques";

export type HarborClueKind = "scene" | "cctv" | "alibi" | "trail" | "stash";

export type HarborClue = {
  id: string;
  kind: HarborClueKind;
  /** World coordinates (cm) where the clickable glowing clue spot spawns on the Harbor street. */
  x: number;
  z: number;
  room: string;
  roomName: string;
  /** Short icon + title shown on the world marker & visual evidence card. */
  icon: string;
  title: string;
  /** Crisp visual badge stamp (e.g. "11:21 PM", "BEAR FUR", "FLOUR PRINT"). */
  stamp: string;
  /** Accent swatch color matching the visual tell (helps picture-led matching!). */
  accent: string;
  /** One short plain-English visual caption (no walls of text). */
  caption: string;
  /** Optional suspect this clue visually points toward or clears. */
  suspect?: HarborSuspectId;
  clears?: HarborSuspectId;
  /** Rewind sightings unlocked the instant a player finds this clue! */
  sightings: RewindSighting[];
};

export type HarborStatement = {
  suspect: HarborSuspectId;
  /** Short alibi claim spoken when you talk to them. */
  alibiLine: string;
  /** Helpful visual witness tip (for innocent locals who spotted movement on the street!). */
  witnessTip: string | null;
  /** Lilac ("says") Rewind sighting added when you interview this suspect. */
  sighting: RewindSighting;
};

export type ConfrontationStep = {
  id: string;
  /** The culprit's bold spoken lie. */
  lie: string;
  /** Plain-English prompt ("Show the picture proof that breaks this lie"). */
  prompt: string;
  /** Any of these clue kinds cleanly breaks the lie (generous!). */
  acceptedKinds: HarborClueKind[];
  /** Friendly hint shown if the player picks a different clue. */
  hint: string;
  /** Culprit's cracked reaction line when caught! */
  crackedLine: string;
};

export type HarborNight = {
  nightNumber: number;
  seed: number;
  /** Crime title card, e.g. "THE STOLEN MASTER TAPE". */
  title: string;
  /** Target building & room where the crime occurred. */
  targetBuilding: HarborBuildingId;
  targetBuildingName: string;
  targetRoom: string;
  targetRoomName: string;
  targetX: number;
  targetZ: number;
  /** Short 1-line briefing headline. */
  headline: string;
  missingItem: string;
  missingIcon: string;
  /** Crime clock window (minutes since 11:00 PM). */
  crimeMinute: number;
  spanMinutes: number;
  culprit: HarborSuspectId;
  motive: string;
  /** 5 physical picture-led clues placed around the 4 buildings. */
  clues: HarborClue[];
  /** Spoken alibis + witness tips for all 4 locals. */
  statements: Record<HarborSuspectId, HarborStatement>;
  /** 2 quick visual lie-breaking confrontation steps. */
  confrontation: ConfrontationStep[];
  /** Full ground-truth Rewind sightings of the culprit for the 12-second "How They Did It" replay! */
  truthReplaySightings: RewindSighting[];
};

export type SuspectProfile = {
  id: HarborSuspectId;
  name: string;
  shortName: string;
  role: string;
  building: HarborBuildingId;
  homeRoom: string;
  homeRoomName: string;
  homeX: number;
  homeZ: number;
  /** Unmistakable visual tell for picture-led clues (no reading bios!). */
  swatch: string;
  colorWord: string;
  tellIcon: string;
  tellObject: string;
  stashIcon: string;
  stashItem: string;
  stashRoom: string;
  stashRoomName: string;
  stashX: number;
  stashZ: number;
  alibiStamp: string;
};

export const HARBOR_SUSPECTS: Record<HarborSuspectId, SuspectProfile> = {
  marco: {
    id: "marco",
    name: "Marco the Bear",
    shortName: "Marco",
    role: "Harbor Bakery Chef",
    building: "bakery",
    homeRoom: "bakery",
    homeRoomName: "Harbor Bakery",
    homeX: 2245,
    homeZ: 6,
    swatch: "#F5D061",
    colorWord: "white chef apron & red scarf",
    tellIcon: "🥐",
    tellObject: "Flour-dusted boot print",
    stashIcon: "🥾",
    stashItem: "Soaking wet floury boots",
    stashRoom: "bistro",
    stashRoomName: "Bistro Loft",
    stashX: 2145,
    stashZ: 325,
    alibiStamp: "OVEN TIMER · 11:20 PM",
  },
  arthur: {
    id: "arthur",
    name: "Arthur the Owl",
    shortName: "Arthur",
    role: "Black Cat Antiques Dealer",
    building: "antiques",
    homeRoom: "antiques",
    homeRoomName: "Black Cat Antiques",
    homeX: 2890,
    homeZ: 6,
    swatch: "#45D49B",
    colorWord: "emerald tweed coat & brass glasses",
    tellIcon: "👓",
    tellObject: "Smudged brass spectacle cloth",
    stashIcon: "🌂",
    stashItem: "Dripping emerald umbrella",
    stashRoom: "attic",
    stashRoomName: "Antique Attic",
    stashX: 2810,
    stashZ: 330,
    alibiStamp: "CLOCK CHIME · 11:20 PM",
  },
  nora: {
    id: "nora",
    name: "Nora the Raven",
    shortName: "Nora",
    role: "Harbor FM 99.1 DJ",
    building: "radio",
    homeRoom: "studio",
    homeRoomName: "Harbor FM Studio",
    homeX: 315,
    homeZ: 284,
    swatch: "#FF6396",
    colorWord: "glowing pink headphones",
    tellIcon: "🎧",
    tellObject: "Snapped pink headphone tie",
    stashIcon: "📼",
    stashItem: "Rain-streaked mic jacket",
    stashRoom: "records",
    stashRoomName: "Vinyl Lounge",
    stashX: 330,
    stashZ: 105,
    alibiStamp: "ON-AIR LOG · 11:20 PM",
  },
  clara: {
    id: "clara",
    name: "Clara the Fawn",
    shortName: "Clara",
    role: "Halden Robotics Engineer",
    building: "halden",
    homeRoom: "halden_lab4",
    homeRoomName: "Halden · Lab 4",
    homeX: 1170,
    homeZ: 284,
    swatch: "#5CE1FF",
    colorWord: "white lab coat & cyan badge",
    tellIcon: "🪪",
    tellObject: "Cracked cyan Halden clip",
    stashIcon: "🧤",
    stashItem: "Wet lab coat on lobby hook",
    stashRoom: "halden_lobby",
    stashRoomName: "Halden · Lobby",
    stashX: 1410,
    stashZ: 110,
    alibiStamp: "LAB KEYCARD · 11:20 PM",
  },
};

export const HARBOR_SUSPECT_LIST: SuspectProfile[] = Object.values(HARBOR_SUSPECTS);

type CrimeTemplate = {
  building: HarborBuildingId;
  buildingName: string;
  owner: HarborSuspectId;
  room: string;
  roomName: string;
  x: number;
  z: number;
  title: string;
  missingItem: string;
  missingIcon: string;
  headline: string;
  motiveByCulprit: Record<HarborSuspectId, string>;
};

const CRIME_TEMPLATES: CrimeTemplate[] = [
  {
    building: "radio",
    buildingName: "Harbor FM Radio",
    owner: "nora",
    room: "studio",
    roomName: "Harbor FM Studio",
    x: 205,
    z: 345,
    title: "THE STOLEN MASTER TAPE",
    missingItem: "Midnight Jazz Reel",
    missingIcon: "📼",
    headline: "Harbor FM's rare midnight jazz master reel vanished off the ON AIR console at 11:20 PM!",
    motiveByCulprit: {
      marco: "Wanted the secret jazz tape to play at his Bistro grand reopening!",
      arthur: "Planned to auction the rare 1974 master reel as a collector's antique!",
      nora: "N/A",
      clara: "Needed the analog signal reel to calibrate her acoustic drone sensor!",
    },
  },
  {
    building: "halden",
    buildingName: "Halden Lab",
    owner: "clara",
    room: "halden_lab4",
    roomName: "Halden · Lab 4",
    x: 1250,
    z: 345,
    title: "THE MISSING PROTOTYPE CORE",
    missingItem: "Blue Drone Core",
    missingIcon: "🔋",
    headline: "Halden Innovation's glowing robotics core was lifted right off Lab 4's workbench at 11:20 PM!",
    motiveByCulprit: {
      marco: "Thought the battery core would power his busted espresso heater before the storm hit!",
      arthur: "Tried to trade the prototype core to a private harbor collector!",
      nora: "Borrowed the high-voltage core to boost Harbor FM's dying storm transmitter!",
      clara: "N/A",
    },
  },
  {
    building: "bakery",
    buildingName: "Harbor Bakery",
    owner: "marco",
    room: "bakery",
    roomName: "Harbor Bakery",
    x: 2335,
    z: 96,
    title: "THE VANISHED RECIPE TIN",
    missingItem: "Golden Sourdough Tin",
    missingIcon: "🥐",
    headline: "Marco's heirloom sourdough recipe tin disappeared from behind the bakery counter at 11:20 PM!",
    motiveByCulprit: {
      marco: "N/A",
      arthur: "Wanted the 100-year-old harbor recipe booklet for his rare books shelf!",
      nora: "Snatched the tin to read the secret recipe live on her midnight broadcast!",
      clara: "Took the heirloom yeast formula to analyze it under Lab 4's microscope!",
    },
  },
  {
    building: "antiques",
    buildingName: "Black Cat Antiques",
    owner: "arthur",
    room: "antiques",
    roomName: "Black Cat Antiques",
    x: 2785,
    z: 102,
    title: "THE MISSING BRASS COMPASS",
    missingItem: "Harbor Captain's Compass",
    missingIcon: "🧭",
    headline: "A prized brass harbor compass was swiped from Black Cat Antiques' locked case at 11:20 PM!",
    motiveByCulprit: {
      marco: "Claimed the brass compass belonged to his grandfather's fishing boat!",
      arthur: "N/A",
      nora: "Wanted the famous haunted compass as a lucky charm for the radio tower!",
      clara: "Needed the antique magnetized needle to test her harbor navigation rig!",
    },
  },
];

type StreetSpot = { room: string; roomName: string; x: number; z: number };

const STREET_TRAILS: Record<string, StreetSpot> = {
  alley: { room: "alley", roomName: "Harbor Dock Alley", x: 830, z: 72 },
  pier: { room: "pier", roomName: "Harbor Pier", x: 1715, z: 72 },
  lane: { room: "lane", roomName: "Black Cat Lane", x: 2575, z: 72 },
};

/** Pick the outdoor street segment lying right between the culprit's building and the crime building! */
function streetBetween(a: HarborBuildingId, b: HarborBuildingId): StreetSpot {
  const order: HarborBuildingId[] = ["radio", "halden", "bakery", "antiques"];
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  const lo = Math.min(ia, ib);
  const hi = Math.max(ia, ib);
  if (lo <= 0 && hi >= 1) return STREET_TRAILS.alley;
  if (lo <= 1 && hi >= 2) return STREET_TRAILS.pier;
  return STREET_TRAILS.lane;
}

/** Deterministic PRNG (Mulberry32) so any night seed is 100% reproducible & testable. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Format a minute offset from 11:00 PM as e.g. "11:20 PM". */
export function formatNightMinute(minute: number): string {
  const m = Math.max(0, Math.min(59, Math.round(minute)));
  return `11:${String(m).padStart(2, "0")} PM`;
}

/** Harbor's room list shaped for `rewind.ts` / Phaser `rewindMap`. */
export const HARBOR_REWIND_ROOMS = [
  { id: "records", name: "Vinyl Lounge" },
  { id: "studio", name: "Harbor FM Studio" },
  { id: "alley", name: "Harbor Dock Alley", outdoor: true },
  { id: "halden_security", name: "Halden · Security" },
  { id: "halden_lobby", name: "Halden · Lobby" },
  { id: "halden_lab4", name: "Halden · Lab 4" },
  { id: "halden_corridor", name: "Halden · Corridor" },
  { id: "pier", name: "Harbor Pier", outdoor: true },
  { id: "bakery", name: "Harbor Bakery" },
  { id: "bistro", name: "Bistro Loft" },
  { id: "lane", name: "Black Cat Lane", outdoor: true },
  { id: "antiques", name: "Black Cat Antiques" },
  { id: "attic", name: "Antique Attic" },
];

/**
 * Generate a complete, playable, logically airtight Harbor mystery for `nightNumber` & `seed`.
 */
export function generateHarborNight(nightNumber = 1, seed = nightNumber * 7919 + 104729): HarborNight {
  const rng = mulberry32(seed);
  // Rotate target building across consecutive nights so back-to-back rounds feel instantly fresh!
  const targetIdx = (Math.abs(nightNumber - 1) + Math.floor(rng() * 4)) % CRIME_TEMPLATES.length;
  const crime = CRIME_TEMPLATES[targetIdx];

  // Culprit is ALWAYS from a DIFFERENT building so their Rewind ghost visibly crosses the rainy street!
  const candidates = HARBOR_SUSPECT_LIST.filter((s) => s.id !== crime.owner);
  const culpritProfile = candidates[Math.floor(rng() * candidates.length)];
  const innocents = HARBOR_SUSPECT_LIST.filter((s) => s.id !== culpritProfile.id);

  // Pick one innocent (not the crime owner) whose alibi gets confirmed by a receipt/log clue,
  // so players cleanly cross someone off their suspect board!
  const clearedSuspect = innocents.find((s) => s.id !== crime.owner) ?? innocents[0];
  const witnessSuspect = innocents.find((s) => s.id !== clearedSuspect.id) ?? innocents[1];

  const trailSpot = streetBetween(culpritProfile.building, crime.building);
  const crimeMinute = 20; // 11:20 PM (clear center of the 11:00–11:40 PM tape!)
  const spanMinutes = 40;

  // 5 generous, picture-led clues placed across the 4 buildings & street:
  const clues: HarborClue[] = [
    {
      id: `n${nightNumber}-scene`,
      kind: "scene",
      x: crime.x,
      z: crime.z,
      room: crime.room,
      roomName: crime.roomName,
      icon: culpritProfile.tellIcon,
      title: culpritProfile.tellObject,
      stamp: `CRIME SCENE · ${formatNightMinute(crimeMinute)}`,
      accent: culpritProfile.swatch,
      caption: `Dropped right beside the missing ${crime.missingItem} — matches ${culpritProfile.shortName}'s ${culpritProfile.colorWord}!`,
      suspect: culpritProfile.id,
      sightings: [
        {
          id: `s-${nightNumber}-scene`,
          who: culpritProfile.id,
          room: crime.room,
          from: crimeMinute - 1,
          to: crimeMinute + 3,
          says: false,
          weight: 3,
          evidence: `n${nightNumber}-scene`,
          title: `${culpritProfile.tellObject} found in ${crime.roomName}`,
        },
      ],
    },
    {
      id: `n${nightNumber}-cctv`,
      kind: "cctv",
      x: 1120,
      z: 100,
      room: "halden_security",
      roomName: "Halden · Security",
      icon: "📹",
      title: "Harbor CCTV Still",
      stamp: `${formatNightMinute(crimeMinute - 3)} · ${trailSpot.roomName.toUpperCase()}`,
      accent: "#5CE1FF",
      caption: `Camera caught ${culpritProfile.shortName} hurrying across ${trailSpot.roomName} toward ${crime.buildingName}!`,
      suspect: culpritProfile.id,
      sightings: [
        {
          id: `s-${nightNumber}-cctv-out`,
          who: culpritProfile.id,
          room: trailSpot.room,
          from: crimeMinute - 4,
          to: crimeMinute - 2,
          says: false,
          weight: 3,
          evidence: `n${nightNumber}-cctv`,
          title: `CCTV: ${culpritProfile.shortName} crossing ${trailSpot.roomName}`,
        },
      ],
    },
    {
      id: `n${nightNumber}-trail`,
      kind: "trail",
      x: trailSpot.x,
      z: trailSpot.z,
      room: trailSpot.room,
      roomName: trailSpot.roomName,
      icon: "👣",
      title: "Wet Escape Tracks",
      stamp: `${formatNightMinute(crimeMinute + 5)} · HEADING HOME`,
      accent: "#8FE3FF",
      caption: `Fresh muddy footprints rushing from ${crime.buildingName} straight back to ${culpritProfile.homeRoomName}!`,
      suspect: culpritProfile.id,
      sightings: [
        {
          id: `s-${nightNumber}-trail-back`,
          who: culpritProfile.id,
          room: trailSpot.room,
          from: crimeMinute + 4,
          to: crimeMinute + 6,
          says: false,
          weight: 2,
          evidence: `n${nightNumber}-trail`,
          title: `Wet tracks heading back toward ${culpritProfile.homeRoomName}`,
        },
        {
          id: `s-${nightNumber}-home-return`,
          who: culpritProfile.id,
          room: culpritProfile.homeRoom,
          from: crimeMinute + 8,
          to: spanMinutes,
          says: false,
          weight: 2,
          evidence: `n${nightNumber}-trail`,
          title: `${culpritProfile.shortName} back at ${culpritProfile.homeRoomName}`,
        },
      ],
    },
    {
      id: `n${nightNumber}-stash`,
      kind: "stash",
      x: culpritProfile.stashX,
      z: culpritProfile.stashZ,
      room: culpritProfile.stashRoom,
      roomName: culpritProfile.stashRoomName,
      icon: culpritProfile.stashIcon,
      title: culpritProfile.stashItem,
      stamp: `SOAKING WET · ${formatNightMinute(crimeMinute + 7)}`,
      accent: culpritProfile.swatch,
      caption: `Hidden inside ${culpritProfile.stashRoomName} — soaked from the storm, with traces of the ${crime.missingItem}!`,
      suspect: culpritProfile.id,
      sightings: [
        {
          id: `s-${nightNumber}-stash`,
          who: culpritProfile.id,
          room: culpritProfile.stashRoom,
          from: crimeMinute + 7,
          to: crimeMinute + 11,
          says: false,
          weight: 3,
          evidence: `n${nightNumber}-stash`,
          title: `${culpritProfile.stashItem} stashed in ${culpritProfile.stashRoomName}`,
        },
      ],
    },
    {
      id: `n${nightNumber}-alibi`,
      kind: "alibi",
      x: clearedSuspect.stashX,
      z: clearedSuspect.stashZ,
      room: clearedSuspect.stashRoom,
      roomName: clearedSuspect.stashRoomName,
      icon: "✅",
      title: `${clearedSuspect.shortName}'s Timestamp Log`,
      stamp: clearedSuspect.alibiStamp,
      accent: "#5CE8B2",
      caption: `Time-stamped log confirms ${clearedSuspect.shortName} stayed inside ${clearedSuspect.homeRoomName} the whole time — cleared!`,
      clears: clearedSuspect.id,
      sightings: [
        {
          id: `s-${nightNumber}-alibi-ok`,
          who: clearedSuspect.id,
          room: clearedSuspect.homeRoom,
          from: 0,
          to: spanMinutes,
          says: false,
          weight: 3,
          evidence: `n${nightNumber}-alibi`,
          title: `${clearedSuspect.shortName} confirmed in ${clearedSuspect.homeRoomName}`,
        },
      ],
    },
  ];

  // Statements & visual witness tips when talking to each local:
  const statements = {} as Record<HarborSuspectId, HarborStatement>;
  for (const s of HARBOR_SUSPECT_LIST) {
    const isCulprit = s.id === culpritProfile.id;
    const isOwner = s.id === crime.owner;
    const isWitness = s.id === witnessSuspect.id;

    const alibiLine = isCulprit
      ? `Me? I stayed right here in ${s.homeRoomName} all night — never even touched the rain!`
      : isOwner
        ? `I stepped away for two minutes at 11:20 PM and my ${crime.missingItem} was gone!`
        : `I was busy in ${s.homeRoomName} all evening. Check my logs if you want!`;

    const witnessTip = isWitness
      ? `Wait — around 11:18 PM I saw someone in a ${culpritProfile.colorWord} hurry past ${trailSpot.roomName}!`
      : isOwner
        ? `Check ${crime.roomName} closely — whoever took it left something behind!`
        : null;

    statements[s.id] = {
      suspect: s.id,
      alibiLine,
      witnessTip,
      sighting: {
        id: `stmt-${nightNumber}-${s.id}`,
        who: s.id,
        room: s.homeRoom,
        from: 0,
        to: spanMinutes,
        says: true,
        weight: 1,
        evidence: `stmt-${s.id}`,
        title: `${s.shortName} claims: stayed in ${s.homeRoomName}`,
      },
    };
  }

  // 2 generous visual lie-breaking confrontation steps:
  const confrontation: ConfrontationStep[] = [
    {
      id: "lie-rain",
      lie: `"Ridiculous! I never even stepped outside ${culpritProfile.homeRoomName} into the rain!"`,
      prompt: "Show the clue that proves they crossed the rainy street:",
      acceptedKinds: ["cctv", "trail", "stash"],
      hint: "Look for a photo, wet footprints, or soaking-wet gear that puts them out in the rain!",
      crackedLine: `"Okay, FINE — I stepped outside for a minute! That doesn't prove I took the ${crime.missingItem}!"`,
    },
    {
      id: "lie-scene",
      lie: `"I was nowhere near ${crime.roomName} at 11:20 PM! You have zero proof!"`,
      prompt: "Show the physical proof tying them directly to the crime:",
      acceptedKinds: ["scene", "stash", "cctv"],
      hint: `Pick the item dropped in ${crime.roomName}, the hidden wet gear, or the CCTV capture!`,
      crackedLine: `"Ugh… you got me! ${crime.motiveByCulprit[culpritProfile.id]}"`,
    },
  ];

  // Ground-truth sightings for the 12-second "How They Did It" Replay (gaps <= 4 min so ghosts walk smoothly!):
  const truthReplaySightings: RewindSighting[] = [
    {
      id: `truth-${nightNumber}-start`,
      who: culpritProfile.id,
      room: culpritProfile.homeRoom,
      from: 10,
      to: 14,
      says: false,
      weight: 3,
      evidence: "truth",
      title: `${culpritProfile.shortName} leaves ${culpritProfile.homeRoomName}`,
    },
    {
      id: `truth-${nightNumber}-out`,
      who: culpritProfile.id,
      room: trailSpot.room,
      from: 17,
      to: 18,
      says: false,
      weight: 3,
      evidence: "truth",
      title: `Sneaking across ${trailSpot.roomName}`,
    },
    {
      id: `truth-${nightNumber}-crime`,
      who: culpritProfile.id,
      room: crime.room,
      from: 20,
      to: 23,
      says: false,
      weight: 3,
      evidence: "truth",
      title: `Taking the ${crime.missingItem}!`,
    },
    {
      id: `truth-${nightNumber}-back`,
      who: culpritProfile.id,
      room: trailSpot.room,
      from: 25,
      to: 26,
      says: false,
      weight: 3,
      evidence: "truth",
      title: `Escaping back across ${trailSpot.roomName}`,
    },
    {
      id: `truth-${nightNumber}-stash`,
      who: culpritProfile.id,
      room: culpritProfile.stashRoom,
      from: 28,
      to: 31,
      says: false,
      weight: 3,
      evidence: "truth",
      title: `Hiding ${culpritProfile.stashItem}`,
    },
    {
      id: `truth-${nightNumber}-home`,
      who: culpritProfile.id,
      room: culpritProfile.homeRoom,
      from: 33,
      to: 40,
      says: false,
      weight: 3,
      evidence: "truth",
      title: `Acting innocent in ${culpritProfile.homeRoomName}`,
    },
  ];

  return {
    nightNumber,
    seed,
    title: crime.title,
    targetBuilding: crime.building,
    targetBuildingName: crime.buildingName,
    targetRoom: crime.room,
    targetRoomName: crime.roomName,
    targetX: crime.x,
    targetZ: crime.z,
    headline: crime.headline,
    missingItem: crime.missingItem,
    missingIcon: crime.missingIcon,
    crimeMinute,
    spanMinutes,
    culprit: culpritProfile.id,
    motive: crime.motiveByCulprit[culpritProfile.id],
    clues,
    statements,
    confrontation,
    truthReplaySightings,
  };
}

/** Collect all Rewind sightings currently unlocked by found clues + interviewed locals. */
export function activeRewindSightings(
  night: HarborNight,
  foundClueIds: ReadonlySet<string>,
  interviewed: ReadonlySet<HarborSuspectId>,
): RewindSighting[] {
  const out: RewindSighting[] = [];
  for (const s of HARBOR_SUSPECT_LIST) {
    if (interviewed.has(s.id)) out.push(night.statements[s.id].sighting);
  }
  for (const c of night.clues) {
    if (foundClueIds.has(c.id)) out.push(...c.sightings);
  }
  return out;
}

/** Compute playful end-of-night detective awards based on how the player played. */
export function nightAwards(stats: { cluesFound: number; mistakes: number; emotesUsed: number; seconds: number }): { icon: string; title: string }[] {
  const awards: { icon: string; title: string }[] = [];
  if (stats.mistakes === 0) awards.push({ icon: "🎯", title: "Clean Sweep" });
  if (stats.cluesFound >= 5) awards.push({ icon: "🔍", title: "Every Last Clue" });
  if (stats.seconds <= 120) awards.push({ icon: "⚡", title: "Speed Detective" });
  if (stats.emotesUsed >= 3) awards.push({ icon: "🎭", title: "Emote Menace" });
  if (!awards.length) awards.push({ icon: "🕵️", title: "Harbor Gumshoe" });
  return awards.slice(0, 3);
}
