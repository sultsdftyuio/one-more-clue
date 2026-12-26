/**
 * Earned detective titles and newspaper review quotes for the ending screen.
 * Pure functions over `PlayerView`, so `npm test` covers every branch.
 */
import type { PlayerView } from "./engine.ts";
import type { Ability } from "./types.ts";

export type OutcomeView = NonNullable<PlayerView["outcome"]>;

export type CreditsInput = {
  case: { roles: { id: string; name: string; ability: Ability }[] };
  players: { id: string; name: string; roles: string[] }[];
  evidence: { source?: string; foundBy?: string }[];
  pins: { by: string }[];
  chain: { by: string; source: string }[];
};

export type EarnedCredit = {
  playerId: string;
  name: string;
  roles: string[];
  title: string;
  citation: string;
};

type Candidate = { key: string; score: number; title: string; citation: (n: number) => string };

const ROLE_FALLBACK: Record<Ability, { title: string; citation: string }> = {
  search: { title: "Night Operator", citation: "Kept watch over the building's records and terminals" },
  interview: { title: "Good Cop on Call", citation: "Held the chair steady across the room's questioning" },
  inspect: { title: "Night Lens", citation: "Kept a close eye on every frame and corner" },
  crosscheck: { title: "Keeper of the File", citation: "Tracked every alibi across the night's timeline" },
  none: { title: "Field Detective", citation: "Backed up the squad through every turn of the night" },
};

const SECOND_HONOURS = [
  { title: "Sharp Eye on the Case", citation: "Turned up leads that kept the whole team moving" },
  { title: "Midnight Investigator", citation: "Stayed on the trail until the truth came out" },
  { title: "Trusted Partner", citation: "Pieced the night together side by side" },
  { title: "First on the Scene", citation: "Helped corner the story before dawn" },
];

/**
 * Gives every detective on the team their own earned credit title based on what they actually
 * turned up, cracked, tied, or pinned during the case. Never repeats a title across teammates,
 * and never shames anyone (even on a tough loss).
 */
export function earnedTitlesFor(view: CreditsInput): EarnedCredit[] {
  const roleById = new Map(view.case.roles.map((r) => [r.id, r]));
  const used = new Set<string>();

  return view.players.map((player, idx) => {
    const mine = view.evidence.filter((e) => e.foundBy === player.id && e.source !== "desk");
    const count = (source: string) => mine.filter((e) => e.source === source).length;
    const presses = count("press");
    const ties = count("crosscheck");
    const searches = count("search");
    const shots = count("inspect");
    const questions = count("interview");
    const pins = view.pins.filter((p) => p.by === player.id).length;
    const chainHits = view.chain.filter((c) => c.by === player.id && c.source !== "desk").length;

    const candidates: Candidate[] = [
      {
        key: "press",
        score: presses * 4.2,
        title: "Story Breaker",
        citation: (n: number) => (n === 1 ? "Cracked a suspect's story wide open with proof" : `Cracked ${n} stories wide open with proof`),
      },
      {
        key: "crosscheck",
        score: ties * 3.8,
        title: "Keeper of the Red String",
        citation: (n: number) => (n === 1 ? "Tied together two claims that couldn't both be true" : `Caught ${n} contradictions on the evidence wall`),
      },
      {
        key: "search",
        score: searches * 2.6,
        title: "Master of the Terminal",
        citation: (n: number) => (n === 1 ? "Pulled a hidden record out of the machines" : `Pulled ${n} hidden records from the machines`),
      },
      {
        key: "inspect",
        score: shots * 2.5,
        title: "Eagle-Eyed Lens",
        citation: (n: number) => (n === 1 ? "Spotted a crucial detail hiding in plain sight" : `Spotted ${n} crucial details in the photos`),
      },
      {
        key: "interview",
        score: questions * 2.4,
        title: "Lead Interrogator",
        citation: (n: number) => (n === 1 ? "Got a suspect talking under pressure" : `Pressed suspects for ${n} key answers`),
      },
      {
        key: "chain",
        score: chainHits * 2.2,
        title: "Linchpin Detective",
        citation: () => "Sparked the hand-off chain that cracked the night open",
      },
      {
        key: "pins",
        score: pins * 1.5,
        title: "Keeper of the Board",
        citation: (n: number) => (n === 1 ? "Pinned key proof up for the whole squad" : `Pinned ${n} key pieces to the team board`),
      },
    ]
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score);

    const rawCounts: Record<string, number> = {
      press: presses,
      crosscheck: ties,
      search: searches,
      inspect: shots,
      interview: questions,
      chain: chainHits,
      pins,
    };

    const roleNames = player.roles.map((id) => roleById.get(id)?.name ?? id);
    const picked = candidates.find((c) => !used.has(c.title));
    if (picked) {
      used.add(picked.title);
      return {
        playerId: player.id,
        name: player.name,
        roles: roleNames,
        title: picked.title,
        citation: picked.citation(rawCounts[picked.key] ?? 1),
      };
    }

    // Fallback to their primary role's honour, or a unique squad honour if shared.
    const primaryAbility = roleById.get(player.roles[0] ?? "")?.ability ?? "none";
    const fallback = ROLE_FALLBACK[primaryAbility];
    if (!used.has(fallback.title)) {
      used.add(fallback.title);
      return { playerId: player.id, name: player.name, roles: roleNames, title: fallback.title, citation: fallback.citation };
    }
    const extra = SECOND_HONOURS.find((h) => !used.has(h.title)) ?? SECOND_HONOURS[idx % SECOND_HONOURS.length];
    used.add(extra.title);
    return { playerId: player.id, name: player.name, roles: roleNames, title: extra.title, citation: extra.citation };
  });
}

/** Newspaper front-page banner and press review quote for how the case ended. */
export function pressReviewFor(outcome: OutcomeView, culpritName: string, accusedName?: string) {
  if (outcome.kind === "solved") {
    const quote =
      outcome.score.stars >= 5
        ? "A textbook takedown before dawn — not a single false step."
        : outcome.score.stars === 4
          ? "Sharp detective work under pressure; the culprit never stood a chance."
          : "A hard-fought night, closed with the right culprit in cuffs.";
    return {
      edition: "MORNING EXTRA",
      stamp: "Case closed",
      headline: `${culpritName.toUpperCase()} CAUGHT BEFORE DAWN`,
      dek: "Squad pieces together every alibi and breaks the culprit's story wide open.",
      quote,
    };
  }
  if (outcome.kind === "walkedOut") {
    return {
      edition: "LATE EDITION",
      stamp: "Walked out",
      headline: `${culpritName.toUpperCase()} WALKS OUT SMILING`,
      dek: "Detectives cornered the right suspect, but couldn't break every lie before they left.",
      quote: "Right culprit in the chair — one solid proof away from sealing it.",
    };
  }
  if (outcome.kind === "wrong") {
    return {
      edition: "MORNING EDITION",
      stamp: "Wrong suspect",
      headline: `REAL CULPRIT SLIPS AWAY IN THE NIGHT`,
      dek: accusedName ? `Squad pointed the finger at ${accusedName} while ${culpritName} made good their escape.` : `${culpritName} slipped away while another suspect took the heat.`,
      quote: "A clever cover story fooled the room tonight.",
    };
  }
  if (outcome.kind === "tooLate") {
    return {
      edition: "MORNING EDITION",
      stamp: "Out of time",
      headline: `CLOCK RUNS OUT BEFORE DAWN`,
      dek: `Morning arrived before the squad could close the net around ${culpritName}.`,
      quote: "The trail was warm, but morning came too fast.",
    };
  }
  return {
    edition: "CASE ARCHIVE",
    stamp: "Cold case",
    headline: `THE TRUTH BEHIND TONIGHT'S MYSTERY`,
    dek: `File unsealed: how ${culpritName} pulled it off.`,
    quote: "Every clue laid bare in the morning file.",
  };
}

export type ShareSummaryInput = {
  caseCode: string;
  caseTitle: string;
  outcome: OutcomeView;
  minutes: number | null;
  players: number;
  hintsUsed: number;
  myTitle?: string;
  url: string;
};

const SHARE_VERDICT: Record<OutcomeView["kind"], string> = {
  solved: "Case closed",
  walkedOut: "Culprit walked out",
  wrong: "Accused the wrong suspect",
  tooLate: "Out of time before dawn",
  gaveUp: "Cold case",
};

/**
 * Spoiler-free shareable front-page summary for WhatsApp, Discord, X, etc.
 * Never includes the culprit's name or motive so friends can still play.
 */
export function frontPageShareText(input: ShareSummaryInput): { title: string; text: string; full: string } {
  const stars = Math.max(0, Math.min(5, Math.round(input.outcome.score.stars)));
  const bar = "★".repeat(stars) + "☆".repeat(5 - stars);
  const verdict = SHARE_VERDICT[input.outcome.kind];
  const timing = input.minutes && input.outcome.kind === "solved" ? ` in ${input.minutes} min` : "";
  const details = [
    `Squad of ${input.players}`,
    `Hints: ${input.hintsUsed}`,
    ...(input.myTitle ? [`My title: ${input.myTitle}`] : []),
  ].join(" · ");

  const title = `The Morning Clue — ${input.caseCode}: ${input.caseTitle}`;
  const text = [
    `📰 ${title}`,
    `${bar} (${stars}/5) · ${verdict}${timing}`,
    details,
    input.outcome.kind === "solved"
      ? "Can your crew beat our score? Play free in the browser:"
      : "Think your crew can crack it? Play free in the browser:",
  ].join("\n");

  return { title, text, full: `${text}\n${input.url}` };
}
