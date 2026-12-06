"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { play, speak } from "@/components/game/audio/sound";
import { recordingOf, useVoice, voiced } from "@/components/game/audio/voices";
import { evidenceIn, type Act } from "@/components/game/context";
import { EvidenceTile } from "@/components/game/evidence/EvidenceCard";
import { buzz, BUZZ } from "@/components/game/haptics";
import { SuspectPortrait } from "@/components/game/parts";
import { quietFinds } from "@/components/game/story/Moments";
import { useTypewriter } from "@/components/game/story/StoryPlayer";
import { Icon } from "@/components/game/ui/Icon";
import { Sheet } from "@/components/game/ui/Sheet";
import { formatSpan } from "@/lib/game/clock";
import type { PlayerView } from "@/lib/game/engine";
import type { CaseSuspect } from "@/lib/game/types";
import { SHRUGS, speakerOf } from "@/lib/game/voice";
import { cx } from "@/lib/cx";
import { plateToScreen } from "@/lib/world/camera";
import { spriteOf } from "@/lib/world/geometry";
import type { WorldPlate } from "@/lib/world/plates";
import type { WorldState } from "@/lib/world/store";
import { useWorldStore } from "./useWorld";
import { ObjectPicture, RoleBand, type PlatePicture } from "./WorldSpotSheet";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const firstName = (name: string) => (/^(Prof\.|Sir|Dame|Lord|Dr\.)\s/.test(name) ? name : name.split(/[\s,(]/)[0]);

type Line = { key: string; who: string; text: string; mood: "answer" | "crack" | "shrug" | "sore" };

function TapeReels({ spinning }: { spinning: boolean }) {
  const reel = (
    <span
      aria-hidden="true"
      className={cx(
        "grid size-6 shrink-0 place-items-center rounded-full border-2 border-cream/85 bg-[#262B47]",
        spinning && "animate-spin [animation-duration:1.8s]",
      )}
    >
      <span className="size-2 rounded-full bg-[repeating-conic-gradient(#F4EEE4_0_15%,transparent_15%_33.3%)]" />
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-ink bg-[#171A2E] px-2 py-1 text-cream">
      {reel}
      <span aria-hidden="true" className="relative h-2.5 w-6 overflow-hidden rounded-full border border-ink bg-[#2B1D14]">
        <span className="absolute inset-y-0 left-0 w-3/5 bg-[#704E38]" />
      </span>
      {reel}
    </span>
  );
}

/** Shared hook for questioning a specific suspect `who` (never jumping to another person). */
function useSuspectSession(view: PlayerView, act: Act, who: string) {
  const suspect: CaseSuspect = useMemo(
    () => view.case.suspects.find((s) => s.name === who) ?? { id: who, name: who, blurb: "" },
    [view.case.suspects, who],
  );
  const questions = useMemo(() => (view.questions ?? []).filter((q) => q.suspect === who), [view.questions, who]);
  const cards = useMemo(
    () => [...questions].sort((a, b) => Number(a.asked) - Number(b.asked) || b.chapter - a.chapter),
    [questions],
  );
  const statements = useMemo(
    () =>
      view.evidence
        .filter((e) => e.body.type === "statement" && e.body.speaker === who)
        .sort((a, b) => (a.foundAt ?? 0) - (b.foundAt ?? 0)),
    [view.evidence, who],
  );
  const pinned = useMemo(
    () =>
      view.pins.flatMap((p) => {
        const e = evidenceIn(view, p.evidenceId);
        return e ? [e] : [];
      }),
    [view],
  );
  const sore = view.helps.sore.find((s) => s.name === who || s.suspect === suspect.id);
  const price = view.deadline ? formatSpan(view.deadline.costs.question) : null;
  const missPrice = view.deadline ? formatSpan(view.deadline.costs.miss) : null;

  const initialLine = useMemo<Line | null>(() => {
    const latest = statements.at(-1);
    if (latest && latest.body.type === "statement") {
      return {
        key: `init-${latest.id}`,
        who,
        text: latest.body.text,
        mood: latest.source === "press" ? "crack" : "answer",
      };
    }
    return null;
  }, [statements, who]);

  const [picked, setPicked] = useState<string | null>(null);
  const [line, setLine] = useState<Line | null>(initialLine);
  const [mode, setMode] = useState<"questions" | "show" | "tapes">("questions");
  const [shownPick, setShownPick] = useState<string | null>(null);

  const card = cards.find((q) => q.id === picked && !q.asked) ?? null;

  useEffect(() => {
    quietFinds.add("interview");
    quietFinds.add("press");
    return () => {
      quietFinds.delete("interview");
      quietFinds.delete("press");
    };
  }, []);

  // Watch for newly found answers/cracks from this suspect
  const heard = useRef<Set<string> | null>(null);
  useEffect(() => {
    const mine = view.evidence.filter((e) => (e.source === "interview" || e.source === "press") && e.foundBy === view.me.id);
    if (!heard.current) {
      heard.current = new Set(mine.map((e) => e.id));
      return;
    }
    const arrived = mine.find((e) => !heard.current!.has(e.id));
    mine.forEach((e) => heard.current!.add(e.id));
    if (!arrived || arrived.body.type !== "statement" || arrived.body.speaker !== who) return;
    const crack = arrived.source === "press";
    const hitsSore = Boolean(sore && sore.about.includes(arrived.id));
    setLine({
      key: arrived.id,
      who,
      text: arrived.body.text,
      mood: crack ? "crack" : hitsSore ? "sore" : "answer",
    });
    if (crack) {
      play("crack");
      buzz(BUZZ.crack);
    }
  }, [view.evidence, view.me.id, who, sore]);

  // Watch for missed shows against this suspect
  const lastShow = view.shows.at(-1);
  const shrugged = useRef(lastShow?.id);
  useEffect(() => {
    if (!lastShow || lastShow.id === shrugged.current) return;
    shrugged.current = lastShow.id;
    if (lastShow.crack || lastShow.suspect !== who) return;
    play("miss");
    buzz(BUZZ.miss);
    setLine({
      key: lastShow.id,
      who,
      text: SHRUGS[view.shows.filter((s) => !s.crack).length % SHRUGS.length],
      mood: "shrug",
    });
  }, [lastShow, view.shows, who]);

  const ask = async (questionId?: string) => {
    const targetId = questionId ?? card?.id;
    if (!targetId) return;
    play("tap");
    if (await act({ type: "ask", evidenceId: targetId })) setPicked(null);
  };

  const show = async () => {
    if (!shownPick) return;
    play("stamp");
    buzz(BUZZ.tap);
    if (await act({ type: "show", suspect: who, evidenceId: shownPick })) {
      setMode("questions");
      setShownPick(null);
    }
  };

  return {
    suspect,
    cards,
    statements,
    pinned,
    sore,
    price,
    missPrice,
    picked,
    setPicked,
    card,
    line,
    setLine,
    mode,
    setMode,
    shownPick,
    setShownPick,
    ask,
    show,
  };
}

/**
 * OPTION 1 · IN THE WORLD:
 * No big side box. The Phaser camera zooms to the suspect where they stand, a soft spotlight dims the edges,
 * their speech bubble comes out of their real sprite in the building, and a compact tape-deck bar sits along the bottom.
 */
export function WorldInterviewInRoom({
  plate,
  view,
  act,
  busy,
  mine,
  who,
  onOpenEvidence,
  onClose,
}: {
  plate: WorldPlate;
  view: PlayerView;
  act: Act;
  busy: boolean;
  mine: string | null;
  who: string;
  onOpenEvidence: (id: string) => void;
  onClose: () => void;
}) {
  const store = useWorldStore();
  const s = useSuspectSession(view, act, who);
  const worldPerson = useMemo(() => plate.people.find((p) => p.suspect === s.suspect.id), [plate.people, s.suspect.id]);
  const shade = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);

  const isFreshSpoken = Boolean(s.line && !s.line.key.startsWith("init-"));
  const blip = useCallback(() => {
    if (isFreshSpoken && s.line) speak(s.line.who);
  }, [isFreshSpoken, s.line]);
  const recording = isFreshSpoken && s.line ? recordingOf(view.case.id, speakerOf(view.case, s.line.who), s.line.text) : null;
  const voice = voiced(recording, s.line?.text ?? "", blip);
  const typed = useTypewriter(s.line?.text ?? "", isFreshSpoken, voice.onLetter, voice.pace);
  useVoice(recording, isFreshSpoken, s.line?.key);

  // Camera goes to the suspect; mood & bob react on their real sprite in the building.
  useEffect(() => {
    if (!worldPerson) return;
    store.getState().look({ kind: "person", id: worldPerson.id });
  }, [worldPerson, store]);

  useEffect(() => {
    if (!worldPerson || !s.line) return;
    const mood = s.line.mood === "crack" ? "cracked" : s.line.mood === "shrug" ? "smug" : s.line.mood === "sore" ? "nervous" : (worldPerson.mood ?? "idle");
    store.getState().setMood(worldPerson.id, mood);
    if (isFreshSpoken) {
      store.getState().setTalking(worldPerson.id, Date.now() + 1400 + s.line.text.length * 42);
    }
    return () => {
      store.getState().setMood(worldPerson.id, worldPerson.mood ?? "idle");
    };
  }, [worldPerson, s.line, isFreshSpoken, store]);

  // Esc or walking away closes the interview cleanly.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!mine || !worldPerson) return;
    return store.subscribe((st, prev) => {
      if (st.positions === prev.positions) return;
      const me = st.positions[mine];
      const them = st.positions[worldPerson.id] ?? worldPerson;
      if (me && Math.abs(me.x - them.x) > 190) onClose();
    });
  }, [store, mine, worldPerson, onClose]);

  const [dockTop, setDockTop] = useState(false);

  // Spotlight + live speech bubble anchored over the suspect's sprite in the room.
  useLayoutEffect(() => {
    if (!worldPerson) return;
    const place = (st: WorldState) => {
      const { feet, box } = spriteOf(plate, worldPerson, st.positions[worldPerson.id]);
      const head = plateToScreen(st.camera, st.viewport, feet.x, box.y);
      const mid = plateToScreen(st.camera, st.viewport, feet.x, box.y + box.h * 0.52);
      const r = Math.max(130, (box.h * st.camera.zoom) / 1.15);
      // On an upright phone, ground-floor suspects stand near the bottom of the screen: put the bar in the space above so it never covers them.
      const putTop = st.viewport.w < 640 && mid.y > st.viewport.h * 0.58;
      setDockTop((prev) => (prev === putTop ? prev : putTop));
      if (shade.current) {
        shade.current.style.background = `radial-gradient(circle ${r.toFixed(0)}px at ${mid.x.toFixed(0)}px ${mid.y.toFixed(0)}px, transparent 58%, rgba(8,11,26,0.62) 100%)`;
      }
      if (bubble.current) {
        const x = clamp(head.x, 150, st.viewport.w - 150);
        const y = putTop ? clamp(head.y, 310, st.viewport.h - 140) : clamp(head.y, 130, st.viewport.h - 270);
        bubble.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, calc(-100% - 2.1rem))`;
        const tail = bubble.current.querySelector<HTMLElement>("[data-tail]");
        if (tail) tail.style.left = `calc(50% + ${clamp(head.x - x, -90, 90).toFixed(1)}px)`;
      }
    };
    place(store.getState());
    return store.subscribe((st, prev) => {
      if (st.camera !== prev.camera || st.viewport !== prev.viewport || st.positions !== prev.positions) place(st);
    });
  }, [plate, store, worldPerson]);

  const unasked = s.cards.filter((q) => !q.asked);
  const shownText = isFreshSpoken ? typed.text : s.line?.text;
  const speakingNow = Boolean(isFreshSpoken && !typed.complete);

  return (
    <>
      <div ref={shade} aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 transition-[background] duration-300" />

      {/* Speech bubble over their real sprite in the building */}
      <div ref={bubble} className="pointer-events-auto fixed top-0 left-0 z-40 w-max max-w-[min(22rem,86vw)] will-change-transform" aria-live="polite">
        <button
          type="button"
          onClick={() => isFreshSpoken && typed.finish()}
          className={cx(
            "world-bubble relative block w-full rounded-3xl border-[3px] border-ink px-4 py-2.5 text-left shadow-card",
            s.line?.mood === "crack"
              ? "bg-coral text-cream"
              : s.line?.mood === "sore"
                ? "bg-[#bfe0ff] text-ink"
                : s.line?.mood === "shrug"
                  ? "bg-lilac text-ink"
                  : "bg-cream text-ink",
          )}
        >
          <span className={cx("block text-[11px] font-extrabold tracking-wide uppercase", s.line?.mood === "crack" ? "text-cream/85" : "text-ink/55")}>
            {s.suspect.name}
            {s.suspect.role ? ` · ${s.suspect.role}` : ""}
          </span>
          {shownText ? (
            <span className="mt-0.5 block text-sm leading-snug font-bold sm:text-base">&ldquo;{shownText}&rdquo;</span>
          ) : (
            <span className="mt-0.5 block text-sm font-bold text-ink/70 italic">Waiting for your question.</span>
          )}
          {s.line?.mood === "crack" && (
            <span className="absolute -top-3.5 -right-2 rotate-12 rounded-xl border-[3px] border-ink bg-cream px-2 font-display text-lg text-coral shadow-pop-sm">
              CRACK!
            </span>
          )}
          <span
            data-tail
            aria-hidden="true"
            className={cx(
              "absolute top-full -mt-[3px] size-0 -translate-x-1/2 border-x-[10px] border-t-[13px] border-x-transparent",
              s.line?.mood === "crack"
                ? "border-t-coral"
                : s.line?.mood === "sore"
                  ? "border-t-[#bfe0ff]"
                  : s.line?.mood === "shrug"
                    ? "border-t-lilac"
                    : "border-t-cream",
            )}
            style={{ left: "50%" }}
          />
        </button>
      </div>

      {/* Compact field tape-deck dock at the bottom */}
      <section
        data-world-interview
        role="region"
        aria-label={`Questioning ${s.suspect.name}`}
        className={cx(
          "pointer-events-auto fixed inset-x-2.5 z-40 mx-auto max-w-xl rounded-[1.75rem] border-[3px] border-ink bg-dusk/95 p-3 text-cream shadow-card",
          dockTop ? "top-[4.5rem]" : "bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
        )}
      >
        {/* Top bar: Lilac role pill + sore spot + tape reels + Show / Tapes / Close */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-lilac px-2.5 py-1 text-xs font-black text-ink shadow-pop-sm">
            <Icon name="mic" className="size-3.5" /> Interviewer
          </span>
          <TapeReels spinning={speakingNow} />
          {s.sore && (
            <span className="rounded-full border-2 border-ink bg-[#bfe0ff] px-2.5 py-0.5 text-xs font-extrabold text-ink">
              Uneasy: {s.sore.topic}
            </span>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                play("tap");
                s.setMode((m) => (m === "show" ? "questions" : "show"));
              }}
              aria-pressed={s.mode === "show"}
              className={cx(
                "inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-1 text-xs font-extrabold shadow-pop-sm",
                s.mode === "show" ? "bg-coral text-cream" : "bg-cream text-ink",
              )}
            >
              <Icon name="target" className="size-3.5" /> Show ({s.pinned.length})
            </button>
            {s.statements.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  play("tap");
                  s.setMode((m) => (m === "tapes" ? "questions" : "tapes"));
                }}
                aria-pressed={s.mode === "tapes"}
                className={cx(
                  "inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-1 text-xs font-extrabold shadow-pop-sm",
                  s.mode === "tapes" ? "bg-mustard text-ink" : "bg-cream text-ink",
                )}
              >
                <Icon name="mic" className="size-3.5" /> Tapes ({s.statements.length})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Stop questioning"
              className="grid size-8 place-items-center rounded-full border-2 border-ink bg-night text-cream hover:bg-coral"
            >
              <Icon name="x" className="size-4" />
            </button>
          </div>
        </div>

        {/* Body: Questions OR Show from board OR Tapes */}
        {s.mode === "questions" && (
          <div className="mt-2.5">
            {unasked.length > 0 ? (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {unasked.map((q) => {
                  const selected = s.picked === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (selected) void s.ask(q.id);
                        else {
                          play("tap");
                          s.setPicked(q.id);
                        }
                      }}
                      className={cx(
                        "flex items-center justify-between gap-2 rounded-2xl border-[3px] border-ink px-3 py-2 text-left text-sm font-bold transition-transform",
                        selected ? "-translate-y-0.5 bg-mustard text-ink shadow-pop-sm" : "bg-cream text-ink shadow-pop-sm hover:-translate-y-0.5",
                      )}
                    >
                      <span className="min-w-0 flex-1 leading-snug">{q.question}</span>
                      <span
                        className={cx(
                          "shrink-0 rounded-full border border-ink px-2 py-0.5 text-[11px] font-black",
                          selected ? "bg-lilac text-ink" : q.lead || !s.price ? "bg-teal text-ink" : "bg-ink/10 text-ink",
                        )}
                      >
                        {selected ? "Ask ▸" : q.lead || !s.price ? "Free" : s.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-2xl border-2 border-dashed border-cream/30 px-3 py-2 text-center text-sm font-bold text-cream/80">
                No new questions for {firstName(s.suspect.name)} right now — show them evidence from the board if something breaks their story.
              </p>
            )}
          </div>
        )}

        {s.mode === "show" && (
          <div className="mt-2.5">
            {s.pinned.length > 0 ? (
              <>
                <div className="corkboard flex gap-2.5 overflow-x-auto rounded-2xl border-2 border-ink !p-2.5">
                  {s.pinned.map((e, i) => (
                    <div key={e.id} className="w-32 shrink-0">
                      <EvidenceTile evidence={e} index={i} selected={s.shownPick === e.id} onOpen={() => s.setShownPick((p) => (p === e.id ? null : e.id))} />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!s.shownPick || busy}
                  onClick={s.show}
                  className="mt-2 w-full rounded-2xl border-[3px] border-ink bg-coral py-2 font-display text-lg text-cream shadow-pop-sm disabled:opacity-50"
                >
                  {s.shownPick ? `Show ${firstName(s.suspect.name)}${s.missPrice ? ` (miss costs ${s.missPrice})` : ""}` : "Tap a pinned clue above to show them"}
                </button>
              </>
            ) : (
              <p className="rounded-2xl border-2 border-dashed border-cream/30 px-3 py-2 text-center text-sm font-bold text-cream/80">
                Nothing is pinned to the board yet. Pin a clue first to confront {firstName(s.suspect.name)} with it.
              </p>
            )}
          </div>
        )}

        {s.mode === "tapes" && (
          <ul className="mt-2.5 grid max-h-40 gap-1.5 overflow-y-auto">
            {s.statements.map((e) => {
              const q = s.cards.find((x) => x.id === e.id);
              return (
                <li key={e.id} className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-cream px-3 py-2 text-ink">
                  <button
                    type="button"
                    onClick={() => {
                      if (e.body.type === "statement") {
                        s.setLine({ key: `${e.id}-${Date.now()}`, who, text: e.body.text, mood: e.source === "press" ? "crack" : "answer" });
                        s.setMode("questions");
                      }
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block text-[11px] font-extrabold text-ink/55">{e.source === "press" ? "Cracked" : (q?.question ?? e.title)}</span>
                    {e.body.type === "statement" && <span className="block truncate text-sm font-bold">&ldquo;{e.body.text}&rdquo;</span>}
                  </button>
                  <button type="button" onClick={() => onOpenEvidence(e.id)} className="shrink-0 rounded-full border-2 border-ink bg-lilac px-2.5 py-0.5 text-xs font-extrabold text-ink">
                    Card
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/**
 * OPTION 2 · RIGHT-SIDE PANEL:
 * Docks on the right like Tech, Photographer and Archivist, with a live close-up of the painted room behind the suspect,
 * the Lilac Interviewer role band + spinning tape reels, question cards, and Show / Tapes drawers.
 */
export function WorldInterviewSheet({
  view,
  act,
  busy,
  who,
  picture,
  roomName,
  onOpenEvidence,
  onClose,
}: {
  view: PlayerView;
  act: Act;
  busy: boolean;
  who: string;
  picture?: PlatePicture | null;
  roomName?: string;
  onOpenEvidence: (id: string) => void;
  onClose: () => void;
}) {
  const s = useSuspectSession(view, act, who);
  const isFreshSpoken = Boolean(s.line && !s.line.key.startsWith("init-"));
  const blip = useCallback(() => {
    if (isFreshSpoken && s.line) speak(s.line.who);
  }, [isFreshSpoken, s.line]);
  const recording = isFreshSpoken && s.line ? recordingOf(view.case.id, speakerOf(view.case, s.line.who), s.line.text) : null;
  const voice = voiced(recording, s.line?.text ?? "", blip);
  const typed = useTypewriter(s.line?.text ?? "", isFreshSpoken, voice.onLetter, voice.pace);
  useVoice(recording, isFreshSpoken, s.line?.key);

  const shownText = isFreshSpoken ? typed.text : s.line?.text;
  const speakingNow = Boolean(isFreshSpoken && !typed.complete);
  const mood = s.line?.mood === "crack" ? "cracked" : s.line?.mood === "shrug" ? "smug" : s.line?.mood === "sore" ? "nervous" : "idle";

  return (
    <Sheet side title={`Questioning ${s.suspect.name}`} onClose={onClose}>
      {/* Painted room close-up with the suspect + speech bubble right in their room */}
      {picture ? (
        <ObjectPicture picture={picture} name={roomName ? `${s.suspect.name} · ${roomName}` : s.suspect.name}>
          <div className="absolute inset-0 flex items-end gap-2.5 p-3 pb-9">
            <div className={cx("relative z-10 w-24 shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]", s.line?.mood === "crack" ? "animate-shake" : "suspect-breathe")}>
              <SuspectPortrait suspect={s.suspect} mood={mood} className="aspect-[5/7] w-full object-contain object-bottom" />
            </div>
            <button
              type="button"
              onClick={() => isFreshSpoken && typed.finish()}
              className={cx(
                "relative z-10 mb-1 min-w-0 flex-1 rounded-2xl rounded-bl-sm border-[3px] border-ink px-3 py-2 text-left shadow-card",
                s.line?.mood === "crack" ? "bg-coral text-cream" : s.line?.mood === "sore" ? "bg-[#bfe0ff] text-ink" : "bg-cream text-ink",
              )}
            >
              {shownText ? (
                <span className="line-clamp-4 block text-sm leading-snug font-bold">&ldquo;{shownText}&rdquo;</span>
              ) : (
                <span className="block text-sm font-bold text-ink/70 italic">Waiting for your question.</span>
              )}
            </button>
          </div>
        </ObjectPicture>
      ) : null}

      <RoleBand
        ability="interview"
        name="Interviewer"
        line={`Question ${firstName(s.suspect.name)}, or break their story`}
        right={<TapeReels spinning={speakingNow} />}
      />

      {s.sore && (
        <p className="mb-3 rounded-2xl border-2 border-ink bg-[#bfe0ff] px-3 py-2 text-sm font-extrabold text-ink">
          Sore spot: {firstName(s.suspect.name)} gets uneasy about {s.sore.topic}.
        </p>
      )}

      {/* Question cards */}
      {s.cards.length > 0 ? (
        <ul className="grid gap-2" aria-label={`Questions for ${s.suspect.name}`}>
          {s.cards.map((q) => (
            <li key={q.id}>
              {q.asked ? (
                <button
                  type="button"
                  onClick={() => {
                    const ans = view.evidence.find((e) => e.id === q.id);
                    if (ans?.body.type === "statement") {
                      s.setLine({ key: `${q.id}-${Date.now()}`, who, text: ans.body.text, mood: "answer" });
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-2xl rounded-tl-md bg-cream/10 px-3 py-2 text-left text-sm font-semibold text-cream/70 hover:bg-cream/15"
                >
                  <Icon name="check" className="size-4 shrink-0 text-teal" />
                  <span className="flex-1">{q.question}</span>
                  <span className="shrink-0 text-xs font-extrabold text-lilac">Play back</span>
                </button>
              ) : (
                <button
                  type="button"
                  aria-pressed={s.picked === q.id}
                  onClick={() => {
                    play("tap");
                    s.setPicked((p) => (p === q.id ? null : q.id));
                  }}
                  className={cx(
                    "flex w-full items-center gap-2 rounded-2xl rounded-tl-md border-[3px] border-ink px-3 py-2.5 text-left font-bold transition-transform",
                    s.picked === q.id ? "-translate-y-0.5 bg-mustard text-ink shadow-pop" : "bg-cream text-ink shadow-pop-sm hover:-translate-y-0.5",
                  )}
                >
                  <span className="flex-1 leading-snug">{q.question}</span>
                  <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-xs font-black", q.lead || !s.price ? "bg-teal text-ink" : "bg-ink/10 text-ink")}>
                    {q.lead || !s.price ? "Free" : s.price}
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border-2 border-dashed border-cream/30 p-3.5 text-center text-sm font-bold text-cream/80">
          No new questions for {firstName(s.suspect.name)} right now. You already have their statement — show them something from the board if it breaks what they said.
        </p>
      )}

      {s.cards.some((q) => !q.asked) && (
        <button
          type="button"
          onClick={() => s.ask()}
          disabled={!s.card || busy}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-[3px] border-ink bg-lilac py-3 font-display text-xl text-ink shadow-[0_6px_0_#141829] transition-transform active:translate-y-1.5 active:shadow-none disabled:opacity-50"
        >
          <Icon name="mic" className="size-5" />
          {s.card ? `Ask ${firstName(s.suspect.name)}` : "Pick a question above"}
        </button>
      )}

      {/* Tactile buttons for Show Evidence & Tapes */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            play("tap");
            s.setMode((m) => (m === "show" ? "questions" : "show"));
          }}
          aria-expanded={s.mode === "show"}
          className={cx(
            "flex items-center justify-center gap-2 rounded-2xl border-[3px] border-ink py-2.5 font-display text-lg shadow-pop-sm",
            s.mode === "show" ? "bg-coral text-cream" : "bg-[#3B2618] text-cream",
          )}
        >
          <Icon name="target" className="size-5" /> Show ({s.pinned.length})
        </button>
        <button
          type="button"
          disabled={!s.statements.length}
          onClick={() => {
            play("tap");
            s.setMode((m) => (m === "tapes" ? "questions" : "tapes"));
          }}
          aria-expanded={s.mode === "tapes"}
          className="flex items-center justify-center gap-2 rounded-2xl border-[3px] border-ink bg-[#2B2F45] py-2.5 font-display text-lg text-cream shadow-pop-sm disabled:opacity-45"
        >
          <Icon name="mic" className="size-5" /> Tapes ({s.statements.length})
        </button>
      </div>

      {s.mode === "show" && (
        <div className="mt-3 rounded-2xl border-2 border-ink bg-night/60 p-3">
          {s.pinned.length > 0 ? (
            <>
              <p className="mb-2 text-xs font-bold text-cream/75">
                Pick a pinned clue that breaks what {firstName(s.suspect.name)} told you.{s.missPrice ? ` A miss costs ${s.missPrice}.` : ""}
              </p>
              <ul className="corkboard grid grid-cols-2 items-start gap-3 rounded-xl border-2 border-ink !p-3">
                {s.pinned.map((e, i) => (
                  <li key={e.id}>
                    <EvidenceTile evidence={e} index={i} selected={s.shownPick === e.id} onOpen={() => s.setShownPick((p) => (p === e.id ? null : e.id))} />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={!s.shownPick || busy}
                onClick={s.show}
                className="mt-3 w-full rounded-2xl border-[3px] border-ink bg-coral py-2.5 font-display text-xl text-cream shadow-pop-sm disabled:opacity-50"
              >
                {s.shownPick ? `Show ${firstName(s.suspect.name)}` : "Pick a clue first"}
              </button>
            </>
          ) : (
            <p className="text-center text-sm font-bold text-cream/75">The board is empty — pin something first to show them.</p>
          )}
        </div>
      )}

      {s.mode === "tapes" && s.statements.length > 0 && (
        <ol className="mt-3 grid gap-2">
          {s.statements.map((e) => {
            const q = s.cards.find((x) => x.id === e.id);
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => onOpenEvidence(e.id)}
                  className={cx(
                    "block w-full rounded-2xl border-2 border-ink p-3 text-left shadow-pop-sm",
                    e.source === "press" ? "bg-[#f8cfc8] text-ink" : "bg-cream text-ink",
                  )}
                >
                  <span className="block text-xs font-extrabold text-ink/55">{e.source === "press" ? "Cracked" : (q?.question ?? e.title)}</span>
                  {e.body.type === "statement" && <span className="mt-0.5 block leading-snug font-bold">&ldquo;{e.body.text}&rdquo;</span>}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </Sheet>
  );
}
