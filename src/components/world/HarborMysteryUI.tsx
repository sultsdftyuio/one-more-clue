"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStore } from "zustand";
import { play, speak } from "@/components/game/audio/sound";
import { cx } from "@/lib/cx";
import { plateToScreen } from "@/lib/world/camera";
import { toPlate } from "@/lib/world/geometry";
import {
  formatNightMinute,
  HARBOR_SUSPECT_LIST,
  HARBOR_SUSPECTS,
  nightAwards,
  type HarborClue,
  type HarborNight,
  type HarborSuspectId,
} from "@/lib/world/harborMystery";
import type { WorldPlate } from "@/lib/world/plates";
import type { Mood } from "@/lib/world/sprites";
import type { WorldStore } from "@/lib/world/store";

/**
 * World-anchored glowing clue markers + pulsing "CRIME SCENE" banner over tonight's target room.
 * Clicking any clue inspects it and adds its visual evidence + Rewind sightings immediately!
 */
export function HarborClueMarkers({
  plate,
  store,
  night,
  foundIds,
  nearClueId,
  onInspectClue,
}: {
  plate: WorldPlate;
  store: WorldStore;
  night: HarborNight;
  foundIds: ReadonlySet<string>;
  nearClueId: string | null;
  onInspectClue: (clue: HarborClue) => void;
}) {
  const rewinding = useStore(store, (s) => s.rewind.open);
  const bannerRef = useRef<HTMLDivElement>(null);
  const clueRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Position markers with GPU-composited translate3d via store.subscribe — ZERO React re-renders while walking!
  useLayoutEffect(() => {
    if (rewinding) return;
    const targetPlate = toPlate(plate, night.targetX, night.targetZ + 92);
    const cluePlates = night.clues.map((c) => ({ id: c.id, wp: toPlate(plate, c.x, c.z) }));
    const place = () => {
      const { camera, viewport: view } = store.getState();
      const valid =
        Boolean(camera && view.w && view.h && Number.isFinite(camera.x) && Number.isFinite(camera.y) && Number.isFinite(camera.zoom) && camera.zoom > 0);
      if (bannerRef.current) {
        if (!valid) {
          bannerRef.current.style.visibility = "hidden";
        } else {
          const tp = plateToScreen(camera, view, targetPlate.x, targetPlate.y);
          const vis = Number.isFinite(tp.x) && Number.isFinite(tp.y) && tp.x > -140 && tp.x < view.w + 140;
          bannerRef.current.style.visibility = vis ? "visible" : "hidden";
          if (vis) bannerRef.current.style.transform = `translate3d(${tp.x.toFixed(1)}px, ${tp.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
      for (const { id, wp } of cluePlates) {
        const el = clueRefs.current[id];
        if (!el) continue;
        if (!valid) {
          el.style.visibility = "hidden";
          continue;
        }
        const pt = plateToScreen(camera, view, wp.x, wp.y);
        const onScreen = Number.isFinite(pt.x) && Number.isFinite(pt.y) && pt.x >= -80 && pt.x <= view.w + 80 && pt.y >= -60 && pt.y <= view.h + 60;
        const found = foundIds.has(id);
        const near = id === nearClueId;
        if (!onScreen || (camera.zoom < 0.22 && !near && found)) {
          el.style.visibility = "hidden";
          continue;
        }
        el.style.visibility = "visible";
        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };
    place();
    return store.subscribe((s, prev) => {
      if (s.camera !== prev.camera || s.viewport !== prev.viewport) place();
    });
  }, [plate, store, night, foundIds, nearClueId, rewinding]);

  if (rewinding) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Unmistakable Crime Scene Ribbon over tonight's target room so players know where to start in half a second! */}
      <div
        ref={bannerRef}
        style={{ visibility: "hidden" }}
        className="pointer-events-none absolute top-0 left-0 will-change-transform flex items-center gap-1.5 rounded-full border-[2.5px] border-ink bg-[#F5C542] px-3 py-0.5 text-[11px] font-black tracking-wider text-ink uppercase shadow-pop-sm"
      >
        <span className="inline-block size-2 animate-ping rounded-full bg-coral" />
        <span>{night.missingIcon} Crime Scene</span>
      </div>

      {/* 5 Picture-Led Physical Clues placed across the 4 buildings & rainy street */}
      {night.clues.map((clue) => {
        const found = foundIds.has(clue.id);
        const near = clue.id === nearClueId;
        return (
          <button
            key={clue.id}
            ref={(el) => {
              clueRefs.current[clue.id] = el;
            }}
            type="button"
            onClick={() => onInspectClue(clue)}
            style={{ visibility: "hidden" }}
            className={cx(
              "pointer-events-auto absolute top-0 left-0 will-change-transform flex items-center gap-1.5 rounded-full border-[2.5px] border-ink px-2.5 py-1 text-xs font-black shadow-pop-sm cursor-pointer",
              found
                ? "bg-[#1a2c2b]/90 text-[#86f2c7] hover:bg-[#23403e]"
                : near
                  ? "bg-mustard text-ink"
                  : "bg-[#FFF6DA] text-ink hover:bg-mustard",
            )}
          >
            <span>{found ? "✓" : clue.icon}</span>
            <span className="max-w-[9.5rem] truncate">{clue.title}</span>
            {!found && near && <span className="rounded bg-ink px-1 text-[10px] font-black text-mustard">E</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Floating labels over live Rewind ghosts + pulsing "⚡ CLASH!" badge when a suspect appears in 2 places at once! */
export function HarborGhostTags({ plate, store }: { plate: WorldPlate; store: WorldStore }) {
  const ghosts = useStore(store, (s) => s.ghosts);
  const camera = useStore(store, (s) => s.camera);
  const view = useStore(store, (s) => s.viewport);
  const open = useStore(store, (s) => s.rewind.open);

  if (!open || !ghosts.length || !view.w || !Number.isFinite(camera.zoom) || camera.zoom <= 0) return null;

  const counts = new Map<string, number>();
  for (const g of ghosts) counts.set(g.who, (counts.get(g.who) ?? 0) + 1);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {ghosts.map((g, idx) => {
        const wp = toPlate(plate, g.x, g.z + 172);
        const pt = plateToScreen(camera, view, wp.x, wp.y);
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null;
        const clash = (counts.get(g.who) ?? 0) > 1;
        const prof = HARBOR_SUSPECTS[g.who as HarborSuspectId];
        return (
          <div
            key={`${g.who}-${g.room}-${idx}`}
            style={{ left: pt.x, top: pt.y }}
            className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center gap-0.5"
          >
            {clash && (
              <span className="animate-bounce rounded-full border-2 border-ink bg-coral px-2 py-0.5 text-[10px] font-black tracking-wide text-cream uppercase shadow-pop-sm">
                ⚡ Alibi Clash!
              </span>
            )}
            <span
              className={cx(
                "rounded-full border-2 border-ink px-2.5 py-0.5 text-[11px] font-black whitespace-nowrap shadow-pop-sm",
                g.says ? "bg-[#cbb5ff] text-ink" : "bg-[#8fe3ff] text-ink",
              )}
            >
              {prof?.shortName ?? g.who} · {g.says ? "Claimed" : g.walking ? "Sneaking!" : "Proof"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Tactile popup card whenever the player finds or inspects a physical clue. */
export function HarborCluePopup({
  clue,
  onClose,
  onOpenRewind,
}: {
  clue: HarborClue;
  onClose: () => void;
  onOpenRewind: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-label={clue.title}
      className="pointer-events-auto fixed inset-0 z-40 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-md rounded-3xl border-[3px] border-ink bg-[#FFF9EB] p-5 text-ink shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-0.5 text-[11px] font-black tracking-wider uppercase"
            style={{ backgroundColor: clue.accent }}
          >
            {clue.stamp}
          </span>
          <span className="text-xs font-extrabold text-ink/60">{clue.roomName}</span>
        </div>

        <div className="mt-4 flex items-center gap-4 rounded-2xl border-[2.5px] border-ink bg-[#151D36] p-4 text-cream">
          <div
            className="grid size-16 shrink-0 place-items-center rounded-2xl border-[2.5px] border-ink text-4xl shadow-pop-sm"
            style={{ backgroundColor: clue.accent }}
          >
            {clue.icon}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-xl leading-tight text-mustard">{clue.title}</h3>
            <p className="mt-1 text-sm font-bold leading-snug text-cream/90">{clue.caption}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border-2 border-ink/15 bg-ink/5 px-3 py-2 text-xs font-extrabold text-ink/75">
          <span>📼 Added to your Rewind Tape!</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRewind();
            }}
            className="rounded-full border-2 border-ink bg-[#8fe3ff] px-3 py-0.5 font-black text-ink hover:bg-mustard cursor-pointer"
          >
            Watch Rewind ⏪
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-2xl border-[3px] border-ink bg-mustard py-2.5 font-display text-lg text-ink shadow-pop-sm hover:brightness-105 cursor-pointer"
        >
          Keep Investigating
        </button>
      </div>
    </div>
  );
}

/** Picture-led Case Notebook modal listing all discovered clues, witness tips, and room shortcuts. */
export function HarborCaseBoard({
  night,
  foundIds,
  interviewed,
  onClose,
  onJumpRoom,
  onOpenRewind,
  onOpenSolve,
}: {
  night: HarborNight;
  foundIds: ReadonlySet<string>;
  interviewed: ReadonlySet<HarborSuspectId>;
  onClose: () => void;
  onJumpRoom: (roomId: string) => void;
  onOpenRewind: () => void;
  onOpenSolve: () => void;
}) {
  const foundClues = night.clues.filter((c) => foundIds.has(c.id));
  const missingClues = night.clues.filter((c) => !foundIds.has(c.id));

  return (
    <div
      role="dialog"
      aria-label="Case Board"
      className="pointer-events-auto fixed inset-0 z-40 grid place-items-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-[3px] border-ink bg-[#121931] text-cream shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-white/10 bg-[#1B2444] p-4">
          <div>
            <p className="text-[11px] font-black tracking-widest text-mustard uppercase">
              Night #{night.nightNumber} · {night.targetBuildingName}
            </p>
            <h2 className="font-display text-2xl leading-tight text-cream">
              {night.missingIcon} {night.title}
            </h2>
            <p className="mt-0.5 text-xs font-bold text-cream/80">{night.headline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-black text-ink hover:bg-mustard cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-4">
          {/* Found Picture Clues */}
          <div>
            <h3 className="text-xs font-black tracking-wider text-cream/70 uppercase">
              Evidence Found ({foundClues.length} / {night.clues.length})
            </h3>
            {foundClues.length === 0 ? (
              <p className="mt-2 rounded-2xl border-2 border-dashed border-white/20 p-3 text-xs font-bold text-cream/70">
                No clues collected yet — head to <strong className="text-mustard">{night.targetRoomName}</strong> and click any glowing clue!
              </p>
            ) : (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {foundClues.map((c) => (
                  <div key={c.id} className="flex items-start gap-3 rounded-2xl border-2 border-ink bg-[#FFF9EB] p-3 text-ink shadow-pop-sm">
                    <div
                      className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ink text-2xl"
                      style={{ backgroundColor: c.accent }}
                    >
                      {c.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-black tracking-wider text-ink/60 uppercase">{c.stamp}</p>
                      <p className="font-display text-sm leading-tight">{c.title}</p>
                      <p className="mt-0.5 text-xs font-bold leading-snug text-ink/80">{c.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {missingClues.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-extrabold text-cream/65">Unsearched leads:</span>
                {missingClues.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpRoom(c.room);
                    }}
                    className="rounded-full border-2 border-ink bg-white/10 px-2.5 py-0.5 text-[11px] font-extrabold text-cream hover:bg-mustard hover:text-ink cursor-pointer"
                  >
                    📍 {c.roomName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Suspects & Witness Statements */}
          <div>
            <h3 className="text-xs font-black tracking-wider text-cream/70 uppercase">Suspects & Witness Notes</h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {HARBOR_SUSPECT_LIST.map((s) => {
                const talked = interviewed.has(s.id);
                const cleared = foundClues.some((c) => c.clears === s.id);
                const flagged = foundClues.filter((c) => c.suspect === s.id).length;
                const stmt = night.statements[s.id];
                return (
                  <div key={s.id} className="rounded-2xl border-2 border-white/15 bg-white/5 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="size-3.5 rounded-full border border-ink" style={{ backgroundColor: s.swatch }} />
                        <span className="font-display text-sm text-cream">{s.name}</span>
                      </div>
                      {cleared ? (
                        <span className="rounded-full bg-[#5CE8B2] px-2 py-0.5 text-[10px] font-black text-ink">✓ Cleared</span>
                      ) : flagged > 0 ? (
                        <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-black text-cream">
                          🔍 {flagged} {flagged === 1 ? "clue" : "clues"}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-cream/55">{s.homeRoomName}</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-cream/80">
                      {talked ? `"${stmt.alibiLine}"` : `Not questioned yet — visit ${s.homeRoomName}.`}
                    </p>
                    {talked && stmt.witnessTip && (
                      <p className="mt-1 rounded-lg bg-mustard/15 px-2 py-1 text-[11px] font-extrabold text-mustard">
                        👁 Witness tip: {stmt.witnessTip}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-white/10 bg-[#0D1326] p-3.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRewind();
            }}
            className="rounded-2xl border-[2.5px] border-ink bg-[#8fe3ff] px-4 py-2 text-sm font-black text-ink shadow-pop-sm hover:brightness-105 cursor-pointer"
          >
            ⏪ Watch Street Rewind
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSolve();
            }}
            className="rounded-2xl border-[2.5px] border-ink bg-mustard px-5 py-2 font-display text-base text-ink shadow-pop-sm hover:brightness-105 cursor-pointer"
          >
            ⚖️ Accuse & Confront
          </button>
        </div>
      </div>
    </div>
  );
}

/** Standalone Street-Wide Rewind Tape Deck for Harbor — scrubs ghosts live across all 4 buildings! */
export function HarborRewindDeck({
  store,
  night,
  sightingCount,
  onClose,
}: {
  store: WorldStore;
  night: HarborNight;
  sightingCount: number;
  onClose: () => void;
}) {
  const minute = useStore(store, (s) => s.rewind.minute);
  const ghosts = useStore(store, (s) => s.ghosts);
  const [playing, setPlaying] = useState(false);

  const hasClash = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of ghosts) counts.set(g.who, (counts.get(g.who) ?? 0) + 1);
    return [...counts.values()].some((c) => c > 1);
  }, [ghosts]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      const cur = store.getState().rewind.minute;
      if (cur >= night.spanMinutes) {
        setPlaying(false);
        return;
      }
      store.getState().dragRewind(cur + 1, "me", false);
    }, 240);
    return () => window.clearInterval(t);
  }, [playing, store, night.spanMinutes]);

  const setMin = (m: number) => store.getState().dragRewind(Math.max(0, Math.min(night.spanMinutes, m)), "me", false);

  return (
    <section
      aria-label="Harbor Rewind Tape"
      className="pointer-events-auto fixed inset-x-3 bottom-3 z-30 mx-auto max-w-2xl rounded-3xl border-[3px] border-ink bg-[linear-gradient(#1a2546,#0d1430)] p-3.5 text-[#d9ecff] shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMin(minute - 4)}
            className="grid size-10 place-items-center rounded-full border-2 border-ink bg-[#d9ecff] font-black text-ink shadow-pop-sm cursor-pointer"
            aria-label="Back 4 minutes"
          >
            ⏪
          </button>
          <button
            type="button"
            onClick={() => {
              if (!playing && minute >= night.spanMinutes) setMin(0);
              setPlaying((v) => !v);
            }}
            className="grid size-11 place-items-center rounded-full border-2 border-ink bg-[#8fe3ff] font-black text-ink shadow-pop-sm cursor-pointer"
            aria-label={playing ? "Pause rewind" : "Play rewind"}
          >
            {playing ? "⏸" : "▶"}
          </button>
          <button
            type="button"
            onClick={() => setMin(minute + 4)}
            className="grid size-10 place-items-center rounded-full border-2 border-ink bg-[#d9ecff] font-black text-ink shadow-pop-sm cursor-pointer"
            aria-label="Forward 4 minutes"
          >
            ⏩
          </button>
          <div className="ml-1">
            <p className="font-mono text-lg font-black leading-none text-mustard">{formatNightMinute(minute)}</p>
            <p className="mt-0.5 text-[11px] font-bold text-[#d9ecff]/75">
              {hasClash
                ? "⚡ Two ghosts for one suspect — their alibi is a LIE!"
                : sightingCount === 0
                  ? "Find clues or talk to locals to reveal ghosts on the street!"
                  : "Cyan = Real Proof · Lilac = Claimed Story"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border-2 border-ink bg-cream px-3.5 py-1.5 text-xs font-black text-ink hover:bg-mustard cursor-pointer"
        >
          Done
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="font-mono text-[11px] font-bold text-[#d9ecff]/70">11:00</span>
        <input
          type="range"
          min={0}
          max={night.spanMinutes}
          step={1}
          value={minute}
          onChange={(e) => {
            setPlaying(false);
            setMin(Number(e.target.value));
          }}
          aria-label="Rewind timeline minute"
          className="h-2.5 flex-1 cursor-pointer accent-[#8fe3ff]"
        />
        <span className="font-mono text-[11px] font-bold text-[#d9ecff]/70">11:40</span>
      </div>
    </section>
  );
}

/** Generous 2-Step Visual Confrontation ("Pick Culprit -> Break 2 Lies with Picture Proof"). */
export function HarborConfrontationModal({
  night,
  foundIds,
  onClose,
  onSuspectMood,
  onMistake,
  onSolved,
}: {
  night: HarborNight;
  foundIds: ReadonlySet<string>;
  onClose: () => void;
  onSuspectMood: (suspect: HarborSuspectId, mood: Mood) => void;
  onMistake: () => void;
  onSolved: () => void;
}) {
  const [accused, setAccused] = useState<HarborSuspectId | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [feedback, setFeedback] = useState<{ kind: "hint" | "cracked"; text: string } | null>(null);
  const foundClues = night.clues.filter((c) => foundIds.has(c.id));

  const pickSuspect = (id: HarborSuspectId) => {
    if (id !== night.culprit) {
      play("miss");
      speak(id);
      onMistake();
      const s = HARBOR_SUSPECTS[id];
      setFeedback({
        kind: "hint",
        text: `${s.shortName} shakes their head: "Not me! Check your clues & Rewind around 11:20 PM — look for who left their own building!"`,
      });
      return;
    }
    play("cineHit");
    speak(id);
    onSuspectMood(id, "smug");
    setAccused(id);
    setStepIdx(0);
    setFeedback(null);
  };

  const showProof = (clue: HarborClue) => {
    const step = night.confrontation[stepIdx];
    if (!step) return;
    if (!step.acceptedKinds.includes(clue.kind)) {
      play("miss");
      onMistake();
      setFeedback({ kind: "hint", text: step.hint });
      return;
    }
    play("cineHit");
    if (accused) speak(accused);
    const nextIdx = stepIdx + 1;
    if (nextIdx >= night.confrontation.length) {
      if (accused) onSuspectMood(accused, "cracked");
      setFeedback({ kind: "cracked", text: step.crackedLine });
      window.setTimeout(() => onSolved(), 1050);
    } else {
      if (accused) onSuspectMood(accused, "shocked");
      setFeedback({ kind: "cracked", text: step.crackedLine });
      window.setTimeout(() => {
        if (accused) onSuspectMood(accused, "nervous");
        setStepIdx(nextIdx);
        setFeedback(null);
      }, 1050);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Confront Suspect"
      className="pointer-events-auto fixed inset-0 z-40 grid place-items-center bg-black/65 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-xl rounded-3xl border-[3px] border-ink bg-[#151D36] p-5 text-cream shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-black tracking-widest text-mustard uppercase">
              {accused ? `Break the Lie (${stepIdx + 1} / ${night.confrontation.length})` : "Step 1 · Who Did It?"}
            </p>
            <h2 className="font-display text-2xl text-cream">
              {accused ? `Confronting ${HARBOR_SUSPECTS[accused].name}` : `Who stole the ${night.missingItem}?`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-ink bg-cream px-3 py-1 text-xs font-black text-ink hover:bg-mustard cursor-pointer"
          >
            Back
          </button>
        </div>

        {!accused ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {HARBOR_SUSPECT_LIST.map((s) => {
              const cleared = foundClues.some((c) => c.clears === s.id);
              const flagged = foundClues.filter((c) => c.suspect === s.id).length;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pickSuspect(s.id)}
                  className="flex flex-col items-start gap-1 rounded-2xl border-[2.5px] border-ink bg-[#FFF9EB] p-3.5 text-left text-ink shadow-pop-sm transition hover:-translate-y-0.5 hover:bg-mustard cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-display text-base">
                      <span className="size-3.5 rounded-full border-2 border-ink" style={{ backgroundColor: s.swatch }} />
                      {s.shortName}
                    </span>
                    <span className="text-xl">{s.tellIcon}</span>
                  </div>
                  <span className="text-[11px] font-extrabold text-ink/65">{s.role}</span>
                  <div className="mt-1">
                    {cleared ? (
                      <span className="rounded-full bg-[#5CE8B2] px-2 py-0.5 text-[10px] font-black">✓ Alibi Confirmed</span>
                    ) : flagged > 0 ? (
                      <span className="rounded-full bg-coral px-2 py-0.5 text-[10px] font-black text-cream">
                        🔍 {flagged} matching {flagged === 1 ? "clue" : "clues"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-extrabold text-ink/70">{s.homeRoomName}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border-[2.5px] border-ink bg-[#FFF9EB] p-4 text-ink shadow-pop-sm">
              <p className="text-[11px] font-black tracking-wider text-coral uppercase">
                {HARBOR_SUSPECTS[accused].shortName} claims:
              </p>
              <p className="mt-1 font-display text-lg leading-snug">{night.confrontation[stepIdx]?.lie}</p>
            </div>

            <p className="text-xs font-extrabold text-cream/85">{night.confrontation[stepIdx]?.prompt}</p>

            {foundClues.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-white/25 p-3 text-xs font-bold text-cream/80">
                You haven&apos;t picked up any clues yet! Head back to the street and grab at least 2 clues (like the Crime Scene item or Halden CCTV).
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {foundClues.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => showProof(c)}
                    className="flex items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-[#FFF9EB] p-2.5 text-left text-ink shadow-pop-sm transition hover:-translate-y-0.5 hover:bg-mustard cursor-pointer"
                  >
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-ink text-xl"
                      style={{ backgroundColor: c.accent }}
                    >
                      {c.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-black text-ink/60 uppercase">{c.stamp}</p>
                      <p className="truncate font-display text-sm">{c.title}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {feedback && (
          <p
            className={cx(
              "mt-3 rounded-2xl border-2 border-ink px-3.5 py-2 text-xs font-extrabold shadow-pop-sm",
              feedback.kind === "cracked" ? "bg-[#5CE8B2] text-ink" : "bg-mustard text-ink",
            )}
          >
            {feedback.kind === "cracked" ? "💥 " : "💡 "}
            {feedback.text}
          </p>
        )}
      </div>
    </div>
  );
}

/** 10-Second In-Engine "How They Did It" Replay Overlay — drives live Phaser Rewind ghosts across the street! */
export function HarborTruthReplay({
  store,
  night,
  onDone,
}: {
  store: WorldStore;
  night: HarborNight;
  onDone: () => void;
}) {
  const minute = useStore(store, (s) => s.rewind.minute);
  const culprit = HARBOR_SUSPECTS[night.culprit];

  useEffect(() => {
    const s = store.getState();
    s.openRewind(true);
    s.dragRewind(12, "me", false);
    s.look({ kind: "whole" });

    const timer = window.setInterval(() => {
      const cur = store.getState().rewind.minute;
      if (cur >= 34) {
        window.clearInterval(timer);
        window.setTimeout(onDone, 700);
        return;
      }
      store.getState().dragRewind(cur + 1, "me", false);
    }, 340);

    return () => {
      window.clearInterval(timer);
    };
  }, [store, onDone]);

  const caption =
    minute < 16
      ? `${culprit.shortName} slips out of ${culprit.homeRoomName} into the rain...`
      : minute < 20
        ? `Hurrying across the rainy harbor toward ${night.targetBuildingName}!`
        : minute < 24
          ? `Inside ${night.targetRoomName} — stealing the ${night.missingItem}!`
          : minute < 28
            ? `Rushing back across the street before anyone notices...`
            : `Hiding ${culprit.stashItem} and pretending nothing happened!`;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between">
      <div className="flex items-center justify-between bg-black px-5 py-3 text-cream">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-coral px-2.5 py-0.5 text-[11px] font-black tracking-widest uppercase">
            How They Did It
          </span>
          <span className="font-mono text-base font-black text-mustard">{formatNightMinute(minute)}</span>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="pointer-events-auto rounded-full border-2 border-white/30 bg-white/10 px-3 py-1 text-xs font-extrabold text-cream hover:bg-white/20 cursor-pointer"
        >
          Skip Replay ⏭
        </button>
      </div>

      <div className="bg-black px-6 py-4 text-center text-cream">
        <p className="font-display text-xl text-mustard">{caption}</p>
      </div>
    </div>
  );
}

/** Celebratory Case Solved Card with Star Rating, Detective Awards, & 1-Click "Next Night ▶" Button! */
export function HarborSolvedModal({
  night,
  stats,
  onReplayTruth,
  onNextNight,
  onKeepExploring,
}: {
  night: HarborNight;
  stats: { cluesFound: number; mistakes: number; emotesUsed: number; seconds: number };
  onReplayTruth: () => void;
  onNextNight: () => void;
  onKeepExploring: () => void;
}) {
  const culprit = HARBOR_SUSPECTS[night.culprit];
  const stars = Math.max(3, 5 - stats.mistakes);
  const awards = nightAwards(stats);

  return (
    <div
      role="dialog"
      aria-label="Case Solved"
      className="pointer-events-auto fixed inset-0 z-40 grid place-items-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div className="animate-pop-in w-full max-w-lg rounded-3xl border-[3px] border-ink bg-[#FFF9EB] p-6 text-center text-ink shadow-card">
        <p className="text-xs font-black tracking-widest text-coral uppercase">Night #{night.nightNumber} Closed!</p>
        <h2 className="mt-1 font-display text-3xl text-ink">
          {night.missingIcon} Case Solved!
        </h2>
        <p className="mt-1 text-2xl tracking-widest text-[#E6A21E]" aria-label={`${stars} out of 5 stars`}>
          {"★".repeat(stars)}
          {"☆".repeat(5 - stars)}
        </p>

        <div className="mt-4 rounded-2xl border-[2.5px] border-ink bg-[#151D36] p-4 text-left text-cream">
          <p className="text-[11px] font-black tracking-wider text-mustard uppercase">The Culprit</p>
          <p className="mt-0.5 font-display text-xl">
            {culprit.name} <span className="text-sm font-sans font-bold text-cream/70">({culprit.role})</span>
          </p>
          <p className="mt-1 text-sm font-bold text-cream/90">{night.motive}</p>
        </div>

        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {awards.map((a) => (
            <span
              key={a.title}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-mustard/90 px-3 py-1 text-xs font-black text-ink shadow-pop-sm"
            >
              <span>{a.icon}</span>
              <span>{a.title}</span>
            </span>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onNextNight}
            className="flex-1 rounded-2xl border-[3px] border-ink bg-mustard py-3 font-display text-xl text-ink shadow-pop-sm transition hover:-translate-y-0.5 cursor-pointer"
          >
            Next Night (Night #{night.nightNumber + 1}) ▶
          </button>
        </div>
        <div className="mt-2 flex justify-center gap-3 text-xs font-extrabold text-ink/70">
          <button type="button" onClick={onReplayTruth} className="underline hover:text-ink cursor-pointer">
            Watch Replay Again
          </button>
          <span>·</span>
          <button type="button" onClick={onKeepExploring} className="underline hover:text-ink cursor-pointer">
            Stay on Street
          </button>
        </div>
      </div>
    </div>
  );
}
