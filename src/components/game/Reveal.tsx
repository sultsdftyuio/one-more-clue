"use client";

import { useEffect, useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { trackEvent } from "@/lib/analytics";
import { earnedTitlesFor, frontPageShareText, pressReviewFor, type EarnedCredit } from "@/lib/game/credits";
import type { PlayerView } from "@/lib/game/engine";
import type { Beat } from "@/lib/game/types";
import { CONFESSES } from "@/lib/game/voice";
import { cx } from "@/lib/cx";
import { carriesSound, GameProvider, nameOf, type Act } from "./context";
import { EvidenceCard } from "./evidence/EvidenceCard";
import { play } from "./audio/sound";
import { FeedbackCard } from "./FeedbackCard";
import { StoryPlayer } from "./story/StoryPlayer";
import { Avatar, Panel, SuspectPortrait } from "./parts";
import { Icon, type IconName } from "./ui/Icon";

const HEADLINES = {
  solved: { stamp: "Case closed", text: "You caught the culprit." },
  wrong: { stamp: "Wrong suspect", text: "The real culprit walks free tonight." },
  gaveUp: { stamp: "Case abandoned", text: "Here's what really happened." },
  tooLate: { stamp: "Out of time", text: "The night ran out before you cracked it." },
  walkedOut: { stamp: "Walked out", text: "You had the right person, but you couldn't break their story." },
};

function PressStars({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${count} of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className="animate-[star-in_0.5s_ease-out_both]" style={{ animationDelay: `${0.35 + i * 0.14}s` }}>
          <Icon name="star" filled={i < count} className={cx("size-7 sm:size-8", i < count ? "text-[#D98A16]" : "text-ink/15")} />
        </span>
      ))}
    </span>
  );
}

function duration(view: PlayerView) {
  if (!view.startedAt || !view.outcome) return null;
  const minutes = Math.max(1, Math.round((view.outcome.at - view.startedAt) / 60000));
  return `${minutes} min`;
}

const FIND: Record<PlayerView["chain"][number]["source"], { icon: IconName; verb: string }> = {
  desk: { icon: "file", verb: "had" },
  search: { icon: "search", verb: "pulled up" },
  interview: { icon: "mic", verb: "got the answer" },
  inspect: { icon: "eye", verb: "spotted" },
  crosscheck: { icon: "scale", verb: "caught" },
  press: { icon: "mic", verb: "cracked" },
};

/** The team's best run of finds, step by step: credit for the hand-offs, not for who tapped the most. */
function TeamChain({ view }: { view: PlayerView }) {
  if (!view.chain.length) return null;
  return (
    <Panel title={view.outcome?.kind === "solved" ? "How you cracked it" : "Your best lead"}>
      <ol className="grid gap-2">
        {view.chain.map((step, i) => (
          <li key={step.id} className="flex items-center gap-3">
            <span className="relative grid size-10 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-mustard text-ink">
              <Icon name={FIND[step.source].icon} className="size-5" />
              {i > 0 && <span aria-hidden className="absolute -top-[0.85rem] h-3 w-[3px] bg-mustard/60" />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-cream/70">
                {nameOf(view, step.by)} {FIND[step.source].verb}
              </span>
              <span className="block font-display text-lg leading-tight text-cream">{step.title}</span>
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

/**
 * Tonight's Detectives: rolling / staggered cast credits giving every teammate their own
 * earned honorific from the moves they made during the investigation.
 */
function CastCredits({ view, credits }: { view: PlayerView; credits: EarnedCredit[] }) {
  return (
    <section aria-label="Tonight's detectives" className="rounded-[2rem] border-[3px] border-ink bg-[#111526] p-5 text-cream shadow-card sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-[0.22em] text-mustard uppercase">Rolling credits</p>
          <h2 className="font-display text-2xl sm:text-3xl">Tonight&apos;s Detectives</h2>
        </div>
        <p className="text-xs font-bold text-cream/55">Room {view.code}</p>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {credits.map((c, i) => {
          const me = c.playerId === view.me.id;
          return (
            <li
              key={c.playerId}
              style={{ animationDelay: `${0.4 + i * 0.14}s` }}
              className={cx(
                "animate-[rise-in_0.45s_ease-out_both] flex items-start gap-3 rounded-2xl border-2 p-3.5",
                me ? "border-mustard bg-mustard/10" : "border-white/12 bg-white/[0.04]",
              )}
            >
              <Avatar name={c.name} index={i} size="md" />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full border border-ink bg-mustard px-2.5 py-0.5 text-[11px] font-black tracking-wide text-ink uppercase">
                  {c.title}
                </span>
                <p className="mt-1 truncate font-display text-xl leading-tight text-cream">
                  {c.name}
                  {me && <span className="ml-1.5 font-sans text-xs font-extrabold text-mustard">(you)</span>}
                </p>
                <p className="text-xs font-extrabold text-cream/60">{c.roles.join(" · ") || "Detective"}</p>
                <p className="mt-1 text-xs leading-snug font-semibold text-cream/80">{c.citation}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Reveal({ view, act, busy, world = false }: { view: PlayerView; act: Act; busy: boolean; world?: boolean }) {
  const [showAll, setShowAll] = useState(false);
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared">("idle");
  const outcome = view.outcome!;
  const solution = view.solution!;
  const culprit = view.case.suspects.find((s) => s.id === solution.culprit)!;
  const report = outcome.report;
  const accused = view.case.suspects.find((s) => s.id === report?.suspectId);
  const headline = HEADLINES[outcome.kind];
  const press = pressReviewFor(outcome, culprit.name, accused?.name);
  const credits = useMemo(() => earnedTitlesFor(view), [view]);
  const myCredit = credits.find((c) => c.playerId === view.me.id);
  const game = useMemo(() => ({ view, act, busy, open: () => undefined }), [view, act, busy]);

  // The confession plays once per device, with a sting; then the morning paper & credits.
  const confessionKey = `omc-confession-${view.code}`;
  const [confession, setConfession] = useState(false);
  useEffect(() => {
    let seen = false;
    try {
      seen = Boolean(window.localStorage.getItem(confessionKey));
    } catch {}
    if (!seen) {
      setConfession(true);
      play(outcome.kind === "solved" ? "solved" : "unsolved");
    }
  }, [confessionKey, outcome.kind]);
  const closeConfession = () => {
    setConfession(false);
    try {
      window.localStorage.setItem(confessionKey, "1");
    } catch {}
  };
  // Nobody confesses to a team that ran out of time, or one they just walked out on.
  const room = view.interrogation;
  const crack = room?.broken.at(-1);
  const lastWords: Beat[] =
    outcome.kind === "tooLate"
      ? []
      : outcome.kind === "walkedOut"
        ? [{ kind: "line", who: culprit.id, text: room?.walkout ?? "" }]
        : [...(crack ? [{ kind: "line" as const, who: culprit.id, text: crack.crack, shocked: true }] : []), { kind: "line", who: culprit.id, text: CONFESSES, shocked: true }, ...solution.confession];
  const confessionBeats: Beat[] = [
    { kind: "title", text: headline.stamp, sub: outcome.kind === "wrong" && accused ? `You accused ${accused.name}.` : (outcome.kind === "tooLate" ? (view.deadline?.lost ?? headline.text) : headline.text) },
    ...lastWords,
  ];

  // Count each finished case once per device, however often the page reloads.
  useEffect(() => {
    const key = `omc-finished-${view.code}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, "1");
    } catch {}
    trackEvent("case_finished", {
      case: view.case.id,
      outcome: outcome.kind,
      stars: outcome.score.stars,
      minutes: view.startedAt ? Math.round((outcome.at - view.startedAt) / 60000) : null,
      players: view.players.length,
      hints: view.hintsUsed,
      mode: view.mode,
      ...(world ? { world: true } : {}),
    });
  }, [outcome, view.case.id, view.code, view.hintsUsed, view.mode, view.players.length, view.startedAt, world]);

  const breakdown = [
    { ok: outcome.score.culprit, label: "Named the culprit", worth: 2 },
    { ok: outcome.score.motive, label: "Got the motive", worth: 1 },
    { ok: outcome.score.evidence, label: view.case.confrontation ? "Broke their story" : "Proof that holds up", worth: 1 },
    { ok: outcome.score.sharp, label: view.case.confrontation ? "Sharp: no wrong answers, at most 1 hint, no walkout" : "Sharp: no wrong answers, at most 1 hint", worth: 1 },
  ];

  const solved = outcome.kind === "solved";

  async function shareFrontPage() {
    const minutes = view.startedAt ? Math.max(1, Math.round((outcome.at - view.startedAt) / 60000)) : null;
    const url = `${window.location.origin}/?ref=share`;
    const payload = frontPageShareText({
      caseCode: view.case.code,
      caseTitle: view.case.title,
      outcome,
      minutes,
      players: view.players.length,
      hintsUsed: view.hintsUsed,
      myTitle: myCredit?.title,
      url,
    });
    const method = "share" in navigator ? "native" : "copy";
    trackEvent("share_clicked", {
      place: "reveal",
      case: view.case.id,
      outcome: outcome.kind,
      stars: outcome.score.stars,
      method,
    });
    try {
      if (navigator.share) {
        await navigator.share({ title: payload.title, text: payload.text, url });
        setShareState("shared");
        window.setTimeout(() => setShareState("idle"), 2400);
        return;
      }
      await navigator.clipboard.writeText(payload.full);
      setShareState("copied");
      window.setTimeout(() => setShareState("idle"), 2400);
    } catch {
      // User dismissed share sheet or clipboard was blocked; fail quietly.
    }
  }

  return (
    <GameProvider value={game}>
      {confession && (
        <StoryPlayer beats={confessionBeats} suspects={view.case.suspects} onDone={closeConfession} finishLabel="Read the morning paper" caseId={view.case.id} loud={carriesSound(view)} />
      )}
      <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 pb-12">
        {/* Front-Page Morning Newspaper Review */}
        <article
          aria-label="The Morning Clue front-page review"
          className="relative overflow-hidden rounded-[1.75rem] border-[3px] border-ink bg-[#F5EFE2] p-5 text-ink shadow-card sm:p-8"
        >
          {/* Masthead */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-2 text-[11px] font-black tracking-[0.18em] text-ink/70 uppercase">
            <span>{view.case.code} · {view.case.title}</span>
            <span>{press.edition}</span>
            <span>{duration(view) ? `SOLVED IN ${duration(view)!.toUpperCase()}` : "DAWN PRESS"}</span>
          </div>
          <div className="border-b-[4px] border-double border-ink py-3 text-center">
            <p className="font-display text-3xl tracking-tight text-ink uppercase sm:text-5xl">The Morning Clue</p>
          </div>

          {/* Press Star Review Ribbon + Angled Verdict Stamp */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-[#EBE2CE] px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <PressStars count={outcome.score.stars} />
                <span className="rounded-full border border-ink bg-cream px-2 py-0.5 font-mono text-xs font-black">
                  {outcome.score.stars}/5 PRESS RATING
                </span>
              </div>
              <p className="mt-1 text-sm font-extrabold text-ink/80 italic">&ldquo;{press.quote}&rdquo;</p>
            </div>
            <span
              className={cx(
                "shrink-0 -rotate-6 animate-stamp rounded-xl border-[3px] px-3.5 py-1 font-display text-xl uppercase sm:text-2xl",
                solved ? "border-[#147A68] bg-[#D9F4EC] text-[#0E5C4E]" : "border-[#C73E32] bg-[#FCE1DD] text-[#A82D22]",
              )}
            >
              {press.stamp}
            </span>
          </div>

          {/* Banner Headline */}
          <div className="mt-5 border-b-2 border-ink/20 pb-4">
            <h1 className="font-display text-3xl leading-[1.05] text-ink sm:text-5xl">{press.headline}</h1>
            <p className="mt-2 text-base font-extrabold text-ink/75 sm:text-lg">{press.dek}</p>
          </div>

          {/* Two-column newspaper story + culprit halftone mugshot */}
          <div className="mt-5 grid items-start gap-5 sm:grid-cols-12">
            <figure className="mx-auto w-44 shrink-0 rounded-2xl border-[3px] border-ink bg-[#E5DBC5] p-3 text-center shadow-pop-sm sm:col-span-4 sm:w-full">
              <div className="overflow-hidden rounded-xl border-2 border-ink bg-[#1C223D] pt-2">
                <SuspectPortrait suspect={culprit} mood={solved ? "cracked" : "smug"} className="mx-auto w-28 sm:w-32" />
              </div>
              <figcaption className="mt-2 leading-tight">
                <span className="block font-display text-lg text-ink">{culprit.name}</span>
                {culprit.role && <span className="block text-xs font-extrabold text-ink/65 uppercase">{culprit.role}</span>}
              </figcaption>
            </figure>

            <div className="grid gap-3 text-base leading-relaxed font-semibold text-ink/90 sm:col-span-8 sm:text-[1.05rem]">
              {outcome.kind === "tooLate" && view.deadline?.lost && (
                <p className="rounded-xl border-2 border-ink/25 bg-[#FCE1DD] px-3.5 py-2.5 text-sm font-extrabold text-[#7D2018]">
                  {view.deadline.lost}
                </p>
              )}
              <p className="leading-relaxed">
                {solution.explanation}
              </p>
              <div className="mt-1 grid grid-cols-3 gap-2 border-t-2 border-ink/15 pt-3 text-center">
                {[
                  { label: "Time", value: duration(view) ?? "–" },
                  { label: "Hints used", value: String(view.hintsUsed) },
                  { label: "Wrong calls", value: String(view.wrongAnswers) },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border-2 border-ink bg-cream px-2 py-1.5">
                    <dd className="font-display text-xl text-ink">{s.value}</dd>
                    <dt className="text-[11px] font-extrabold text-ink/60 uppercase">{s.label}</dt>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Share our front page bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/20 pt-4">
            <p className="text-xs font-extrabold text-ink/65">
              Spoiler-free summary — never gives away the culprit.
            </p>
            <button
              type="button"
              onClick={shareFrontPage}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border-[3px] border-ink bg-mustard px-5 py-2.5 font-display text-base text-ink shadow-pop-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Icon name={shareState === "idle" ? "share" : "check"} className="size-4" />
              <span aria-live="polite">
                {shareState === "copied"
                  ? "Front page copied!"
                  : shareState === "shared"
                    ? "Front page shared!"
                    : "Share our front page"}
              </span>
            </button>
          </div>
        </article>

        {/* Rolling / Staggered Detective Credits with Earned Titles */}
        <CastCredits view={view} credits={credits} />

        {outcome.kind !== "gaveUp" && outcome.kind !== "tooLate" && (
          <Panel title="Star breakdown">
            <ul className="grid gap-2">
              {breakdown.map((b) => (
                <li key={b.label} className="flex items-center gap-3 rounded-2xl bg-night/40 px-3 py-2">
                  <span className={cx("grid size-7 place-items-center rounded-full border-2 border-ink", b.ok ? "bg-teal text-ink" : "bg-coral text-cream")}>
                    <Icon name={b.ok ? "check" : "x"} className="size-4" />
                  </span>
                  <span className="flex-1 font-bold text-cream">{b.label}</span>
                  <span className="flex gap-0.5">
                    {Array.from({ length: b.worth }, (_, i) => (
                      <Icon key={i} name="star" filled={b.ok} className={cx("size-4", b.ok ? "text-mustard" : "text-cream/20")} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <TeamChain view={view} />

        <FeedbackCard code={view.code} />

        <Panel title="What really happened">
          <ol className="relative grid gap-4 border-l-[3px] border-mustard/40 pl-5">
            {solution.timeline.map((t, i) => (
              <li key={i} className="relative">
                <span className="absolute top-1.5 -left-[1.95rem] size-4 rounded-full border-[3px] border-ink bg-mustard" />
                <p className="font-mono text-sm font-bold text-mustard">{t.time}</p>
                <p className="font-semibold text-cream/90">{t.text}</p>
              </li>
            ))}
          </ol>
        </Panel>

        <section>
          <button
            type="button"
            onClick={() => setShowAll((s) => !s)}
            className="flex w-full items-center justify-between rounded-2xl border-[3px] border-ink bg-dusk px-5 py-4 font-display text-xl text-cream shadow-pop-sm"
            aria-expanded={showAll}
          >
            Every piece of evidence ({view.evidence.length})
            <Icon name="arrow" className={cx("transition-transform", showAll && "rotate-90")} />
          </button>
          {showAll && (
            <div className="mt-4 grid gap-5">
              {view.evidence.map((e) => (
                <EvidenceCard key={e.id} evidence={e} />
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href={world ? `/world/${view.case.id}` : "/host"}>{world ? "Play again in the building" : "Host another case"}</ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Back home
          </ButtonLink>
        </div>
      </div>
    </GameProvider>
  );
}
