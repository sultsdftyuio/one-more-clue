"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PlayerView } from "@/lib/game/engine";
import type { SideJobView } from "@/lib/game/helps";
import type { WorldSpotView } from "@/lib/game/world";
import { cx } from "@/lib/cx";
import type { CastMember } from "@/lib/world/cast";
import type { Spot } from "@/lib/world/geometry";
import type { WorldPlate } from "@/lib/world/plates";
import { inReach, stairsFrom, type Reachable } from "@/lib/world/steer";
import { play } from "@/components/game/audio/sound";
import { Icon } from "@/components/game/ui/Icon";
import { plateToScreen } from "@/lib/world/camera";
import { spriteOf, toPlate } from "@/lib/world/geometry";
import type { WorldState } from "@/lib/world/store";
import { useWorld, useWorldStore } from "./useWorld";

const LEFT = new Set(["arrowleft", "a"]);
const RIGHT = new Set(["arrowright", "d"]);
const UP = new Set(["arrowup", "w"]);
const DOWN = new Set(["arrowdown", "s"]);
const USE = new Set(["e", " ", "enter"]);

/** Keys are for walking only when nothing else wants them: no text box, no open sheet or game. */
function keysAreFree(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return false;
  // A focused button takes Space and Enter itself.
  return !document.querySelector('[role="dialog"], [data-world-interview]');
}

const roomOf = (plate: WorldPlate, x: number, z: number) => plate.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 - 10 && z <= r.z1)?.id ?? null;

/**
 * Walking your detective yourself. On a laptop: arrow keys or WASD walk left and right, up and down take the stairs,
 * and E, Space or Enter uses whatever you're standing at. On a phone: hold ◀ or ▶, tap ▲ or ▼ at the stairs, and the
 * round button uses what's in reach. A prompt says what that is ("E · Priya's laptop"). Tapping people and spots
 * still works too; tapping the floor no longer walks you.
 */
export function WorldControls({
  plate,
  view,
  cast,
  mine,
  onSpot,
  onJob,
  onPerson,
  quiet = false,
}: {
  plate: WorldPlate;
  view: PlayerView;
  cast: Record<string, CastMember>;
  mine: string | null;
  onSpot: (spot: WorldSpotView) => void;
  onJob: (job: SideJobView) => void;
  /** E on a person: question them (the Interviewer) or show their card. */
  onPerson: (personId: string) => void;
  quiet?: boolean;
}) {
  const store = useWorldStore();
  const running = useWorld((s) => s.run);
  const [at, setAt] = useState<Spot | null>(null);
  const [touch, setTouch] = useState(false);
  const [touchSprint, setTouchSprint] = useState(false);
  const [remark, setRemark] = useState<{ id: string; name: string; text: string; key: number; x: number } | null>(null);
  const lastTap = useRef<{ dir: number; at: number }>({ dir: 0, at: 0 });
  const held = useRef(new Set<string>());
  const shiftHeld = useRef(false);
  const touchSprintRef = useRef(false);
  touchSprintRef.current = touchSprint;
  const playing = view.phase === "investigation";

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const forced = new URLSearchParams(window.location.search).has("touch");
    setTouch(coarse || forced);
  }, []);

  // Where my detective stands, as they move.
  useEffect(() => {
    if (!mine) return;
    const base = plate.people.find((p) => p.id === mine);
    const read = (pos: Spot | undefined) => {
      const spot = pos ?? (base ? { x: base.x, z: base.z } : null);
      setAt((prev) => (spot && prev && Math.abs(prev.x - spot.x) < 4 && prev.z === spot.z ? prev : spot));
    };
    read(store.getState().positions[mine]);
    return store.subscribe((s, prev) => {
      if (s.positions !== prev.positions) read(s.positions[mine]);
    });
  }, [store, mine, plate]);

  const things = useMemo<Reachable[]>(() => {
    if (!playing) return [];
    const list: Reachable[] = [];
    for (const s of view.spots) list.push({ kind: "spot", id: s.id, x: s.x, room: s.room, label: s.name });
    for (const j of view.jobs) if (!j.done) list.push({ kind: "job", id: j.id, x: j.spot.x, room: j.spot.room, label: j.spot.name });
    for (const p of plate.people) {
      if (p.detective || !cast[p.id]) continue;
      const pos = store.getState().positions[p.id] ?? { x: p.x, z: p.z };
      list.push({ kind: "person", id: p.id, x: pos.x, room: roomOf(plate, pos.x, pos.z), label: cast[p.id].name });
    }
    for (const l of plate.looks) list.push({ kind: "look", id: l.id, x: l.x, room: l.room, label: l.name });
    return list;
  }, [playing, view.spots, view.jobs, plate, cast, store]);

  const reachable = at ? inReach(plate, at, things) : [];
  const reach = reachable[0] ?? null;
  const [choosing, setChoosing] = useState(false);
  const reachKey = reachable.map((t) => t.id).join("|");
  useEffect(() => setChoosing(false), [reachKey]);
  useEffect(() => {
    store.getState().setNear(reach ? { kind: reach.kind, id: reach.id } : null);
  }, [store, reach?.kind, reach?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const up = at ? stairsFrom(plate, at, 1) : null;
  const down = at ? stairsFrom(plate, at, -1) : null;

  const activate = (thing: Reachable | null) => {
    setChoosing(false);
    const reach = thing;
    if (!reach) return;
    if (reach.kind === "spot") {
      setRemark(null);
      const spot = view.spots.find((s) => s.id === reach.id);
      if (spot) onSpot(spot);
    } else if (reach.kind === "job") {
      setRemark(null);
      const job = view.jobs.find((j) => j.id === reach.id);
      if (job) onJob(job);
    } else if (reach.kind === "look") {
      const look = plate.looks.find((l) => l.id === reach.id);
      if (!look) return;
      play("tap");
      if (mine) store.getState().setTalking(mine, Date.now() + 900);
      setRemark({ id: look.id, name: look.name, text: look.line, key: Date.now(), x: look.x });
    } else if (store.getState().selected === reach.id) {
      store.getState().select(null);
    } else {
      setRemark(null);
      onPerson(reach.id);
    }
  };

  // A suspect's card (and any prop remark) closes once you walk away from it.
  useEffect(() => {
    if (!mine) return;
    return store.subscribe((s, prev) => {
      if (s.positions === prev.positions) return;
      const me = s.positions[mine];
      if (me) {
        setRemark((r) => (r && Math.abs(me.x - r.x) > 160 ? null : r));
      }
      if (!s.selected) return;
      const person = plate.people.find((p) => p.id === s.selected);
      if (!person || person.detective) return;
      const them = s.positions[person.id] ?? person;
      if (me && Math.abs(me.x - them.x) > 160) s.select(null);
    });
  }, [store, mine, plate]);

  useEffect(() => {
    if (!remark) return;
    const t = window.setTimeout(() => setRemark(null), 4200);
    return () => window.clearTimeout(t);
  }, [remark]);
  const use = () => {
    if (reachable.length > 1 && !choosing) {
      setChoosing(true);
      play("tap");
      return;
    }
    activate(reach);
  };
  const pick = useRef((n: number) => activate(reachable[n] ?? null));
  pick.current = (n: number) => activate(reachable[n] ?? null);
  const choosingRef = useRef(choosing);
  choosingRef.current = choosing;
  const useRef_ = useRef(use);
  useRef_.current = use;

  // Keys.
  useEffect(() => {
    if (!mine) return;
    const steer = () => {
      const l = [...held.current].some((k) => LEFT.has(k));
      const r = [...held.current].some((k) => RIGHT.has(k));
      const dir = l === r ? 0 : l ? -1 : 1;
      store.getState().setSteer(dir);
      store.getState().setRun(dir !== 0 && (shiftHeld.current || touchSprintRef.current));
    };
    const down = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        shiftHeld.current = true;
        steer();
        return;
      }
      if (!keysAreFree(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const lk = e.key.toLowerCase();
      shiftHeld.current = e.shiftKey;
      if (LEFT.has(lk) || RIGHT.has(lk)) {
        e.preventDefault();
        held.current.add(lk);
        steer();
      } else if (UP.has(lk) || DOWN.has(lk)) {
        e.preventDefault();
        if (!e.repeat) {
          store.getState().setRun(e.shiftKey || touchSprintRef.current);
          store.getState().requestClimb(UP.has(lk) ? 1 : -1);
        }
      } else if (choosingRef.current && /^[1-9]$/.test(e.key)) {
        e.preventDefault();
        pick.current(Number(e.key) - 1);
      } else if (e.key === "Escape") {
        setRemark(null);
        store.getState().select(null);
      } else if (USE.has(lk) && !e.repeat) {
        // Space and Enter on a focused button press the button, as they should.
        if ((e.key === " " || e.key === "Enter") && (e.target as HTMLElement)?.tagName === "BUTTON") return;
        e.preventDefault();
        useRef_.current();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        shiftHeld.current = false;
        steer();
        return;
      }
      shiftHeld.current = e.shiftKey;
      if (held.current.delete(e.key.toLowerCase())) steer();
    };
    const blur = () => {
      held.current.clear();
      shiftHeld.current = false;
      steer();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      store.getState().setSteer(0);
      store.getState().setRun(false);
    };
  }, [store, mine]);

  if (!mine || quiet) return null;
  const hold = (dir: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      const now = performance.now();
      const doubleTap = lastTap.current.dir === dir && now - lastTap.current.at < 340;
      lastTap.current = { dir, at: now };
      store.getState().setRun(doubleTap || touchSprintRef.current);
      store.getState().setSteer(dir);
    },
    onPointerUp: () => {
      store.getState().setSteer(0);
      if (!touchSprintRef.current) store.getState().setRun(false);
    },
    onPointerCancel: () => {
      store.getState().setSteer(0);
      if (!touchSprintRef.current) store.getState().setRun(false);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const pad = "pointer-events-auto grid size-14 touch-none place-items-center rounded-full border-[3px] border-ink bg-cream/90 font-black text-2xl text-ink shadow-pop-sm active:translate-y-0.5 active:bg-mustard";
  const verb = reach?.kind === "person" ? "Talk to" : reach?.kind === "job" ? "Play at" : "Look at";

  return (
    <>
      {/* What's in reach: a key bubble floating over the thing itself; the stairs: an arrow over your own head. */}
      <KeyBubble plate={plate} reach={reach} more={reachable.length - 1} mine={mine} touch={touch} stairs={up ? 1 : down ? -1 : 0} onUse={use} />
      {remark && <RemarkBubble key={remark.key} plate={plate} mine={mine} name={remark.name} text={remark.text} onDismiss={() => setRemark(null)} />}
      {choosing && reachable.length > 1 && (
        <div className="pointer-events-auto absolute inset-x-3 bottom-[calc(10.5rem+env(safe-area-inset-bottom))] z-30 mx-auto w-fit max-w-full rounded-3xl border-[3px] border-ink bg-night/95 p-2 shadow-card" role="menu" aria-label="What to use">
          <ul className="flex flex-wrap justify-center gap-2">
            {reachable.slice(0, 6).map((t, i) => (
              <li key={`${t.kind}-${t.id}`}>
                <button
                  type="button"
                  role="menuitem"
                  autoFocus={i === 0}
                  onClick={() => activate(t)}
                  className="world-pop flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-cream py-1.5 pr-3 pl-1.5 text-left font-extrabold text-ink shadow-pop-sm hover:bg-mustard"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <span className="grid size-8 place-items-center rounded-xl bg-ink text-cream">
                    {!touch ? <span className="font-mono text-sm">{i + 1}</span> : <Icon name={t.kind === "person" ? "chat" : t.kind === "job" ? "play" : "eye"} className="size-4" />}
                  </span>
                  <span className="max-w-[11rem] truncate">{t.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {touch && (
        <>
          <div className="pointer-events-none absolute bottom-[calc(5rem+env(safe-area-inset-bottom))] left-3 z-10 flex items-end gap-2">
            <button type="button" aria-label={running ? "Run left" : "Walk left (double-tap to run)"} className={cx(pad, running && store.getState().steer < 0 && "bg-mustard")} {...hold(-1)}>
              ◀
            </button>
            <div className="flex flex-col items-center gap-2">
              {up && (
                <button type="button" aria-label="Go upstairs" className={pad} onClick={() => store.getState().requestClimb(1)}>
                  ▲
                </button>
              )}
              {down && (
                <button type="button" aria-label="Go downstairs" className={pad} onClick={() => store.getState().requestClimb(-1)}>
                  ▼
                </button>
              )}
              <button
                type="button"
                aria-label="Run faster"
                aria-pressed={touchSprint}
                onClick={() => {
                  play("tap");
                  setTouchSprint((prev) => {
                    const next = !prev;
                    store.getState().setRun(next && store.getState().steer !== 0);
                    return next;
                  });
                }}
                className={cx(
                  "pointer-events-auto flex h-9 items-center gap-1 rounded-full border-[3px] border-ink px-2.5 text-xs font-black shadow-pop-sm active:translate-y-0.5",
                  touchSprint || running ? "bg-mustard text-ink" : "bg-cream/90 text-ink/80",
                )}
              >
                <Icon name="bolt" className="size-3.5" /> Run
              </button>
            </div>
            <button type="button" aria-label={running ? "Run right" : "Walk right (double-tap to run)"} className={cx(pad, running && store.getState().steer > 0 && "bg-mustard")} {...hold(1)}>
              ▶
            </button>
          </div>
          <button
            type="button"
            onClick={use}
            disabled={!reach}
            aria-label={reach ? `${verb} ${reach.label}` : "Nothing in reach"}
            className={cx(
              "pointer-events-auto absolute right-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 grid size-16 place-items-center rounded-full border-[3px] border-ink font-display text-lg shadow-pop-sm",
              reach ? "bg-mustard text-ink" : "bg-cream/40 text-ink/50",
            )}
          >
            <Icon name={reach?.kind === "person" ? "chat" : reach?.kind === "job" ? "play" : "eye"} className="size-7" />
          </button>
        </>
      )}
    </>
  );
}

/**
 * The key bubble over whatever's in reach (E, or a tap on phones) with what it does as a picture: an eye to look,
 * a speech bubble to talk, a play button for a side job. At the stairs, an arrow over your own head says which way
 * they go. Placed from world coordinates as the camera moves, like the name tags.
 */
function KeyBubble({
  plate,
  reach,
  more,
  mine,
  touch,
  stairs,
  onUse,
}: {
  plate: WorldPlate;
  reach: Reachable | null;
  more: number;
  mine: string;
  touch: boolean;
  stairs: number;
  onUse: () => void;
}) {
  const store = useWorldStore();
  const thing = useRef<HTMLButtonElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const rewinding = useWorld((s) => s.rewind.open);
  useLayoutEffect(() => {
    const place = (s: WorldState) => {
      if (thing.current && reach) {
        let p: { x: number; y: number };
        const person = reach.kind === "person" ? plate.people.find((q) => q.id === reach.id) : undefined;
        if (person) {
          const { feet, box } = spriteOf(plate, person, s.positions[person.id]);
          p = { x: feet.x, y: box.y - 10 };
        } else {
          const z =
            reach.kind === "job"
              ? (s.view?.jobs.find((j) => j.id === reach.id)?.spot.z ?? 0)
              : reach.kind === "look"
                ? (plate.looks.find((l) => l.id === reach.id)?.z ?? 0)
                : (s.view?.spots.find((q) => q.id === reach.id)?.z ?? 0);
          const at = toPlate(plate, reach.x, z);
          p = { x: at.x, y: at.y - (reach.kind === "look" ? 42 : 70) };
        }
        const sc = plateToScreen(s.camera, s.viewport, p.x, p.y);
        thing.current.style.transform = `translate3d(${sc.x.toFixed(1)}px, ${sc.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      if (arrow.current && stairs) {
        const me = plate.people.find((q) => q.id === mine);
        if (me) {
          const { feet, box } = spriteOf(plate, me, s.positions[mine]);
          const sc = plateToScreen(s.camera, s.viewport, feet.x, box.y - 30);
          arrow.current.style.transform = `translate3d(${sc.x.toFixed(1)}px, ${sc.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    };
    place(store.getState());
    return store.subscribe((s, prev) => {
      if (s.camera !== prev.camera || s.viewport !== prev.viewport || s.positions !== prev.positions) place(s);
    });
  }, [store, plate, reach, mine, stairs]);
  const icon = reach?.kind === "person" ? "chat" : reach?.kind === "job" ? "play" : "eye";
  const verb = reach?.kind === "person" ? "Talk to" : reach?.kind === "job" ? "Play at" : "Look at";
  const isLook = reach?.kind === "look";
  if (rewinding) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-live="polite">
      {reach && (
        <button
          ref={thing}
          key={`${reach.kind}-${reach.id}`}
          type="button"
          onClick={onUse}
          className="pointer-events-auto absolute top-0 left-0 will-change-transform"
        >
          <span
            className={cx(
              "world-bubble flex items-center gap-1 rounded-2xl border-[3px] border-ink px-1.5 py-1 shadow-pop-sm",
              isLook ? "bg-dusk/95 text-cream" : "bg-cream text-ink",
            )}
          >
            {!touch && (
              <kbd
                className={cx(
                  "grid size-6 place-items-center rounded-lg border-2 border-ink font-mono text-sm font-black",
                  isLook ? "bg-cream text-ink" : "bg-mustard text-ink",
                )}
              >
                E
              </kbd>
            )}
            <Icon name={icon} className="size-5" />
            {isLook && <span className="max-w-[9rem] truncate pr-1 text-xs font-extrabold">{reach.label}</span>}
            {more > 0 && <span className="rounded-full bg-ink px-1.5 text-xs font-black text-cream">+{more}</span>}
            <span className="sr-only">
              {verb} {reach.label}
              {more > 0 ? `, and ${more} more nearby` : ""}
            </span>
          </span>
        </button>
      )}
      {stairs !== 0 && (
        <div ref={arrow} className="absolute top-0 left-0 will-change-transform">
          <span className="world-fresh flex items-center gap-1 rounded-2xl border-[3px] border-ink bg-teal px-1.5 py-1 text-ink shadow-pop-sm">
            {!touch && <kbd className="grid size-6 place-items-center rounded-lg border-2 border-ink bg-cream font-mono text-sm font-black">{stairs > 0 ? "↑" : "↓"}</kbd>}
            <Icon name={stairs > 0 ? "up" : "down"} className="size-5" />
            <span className="sr-only">{stairs > 0 ? "Stairs up" : "Stairs down"}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/** A short detective remark floating over your own head after inspecting a non-clue prop in a room. */
function RemarkBubble({
  plate,
  mine,
  name,
  text,
  onDismiss,
}: {
  plate: WorldPlate;
  mine: string;
  name: string;
  text: string;
  onDismiss: () => void;
}) {
  const store = useWorldStore();
  const node = useRef<HTMLButtonElement>(null);
  const rewinding = useWorld((s) => s.rewind.open);
  useLayoutEffect(() => {
    const place = (s: WorldState) => {
      const el = node.current;
      const me = plate.people.find((p) => p.id === mine);
      if (!el || !me) return;
      const { feet, box } = spriteOf(plate, me, s.positions[mine]);
      const head = plateToScreen(s.camera, s.viewport, feet.x, box.y - 34);
      const x = Math.min(Math.max(head.x, 145), Math.max(145, s.viewport.w - 145));
      const y = Math.min(Math.max(head.y, 120), Math.max(120, s.viewport.h - 140));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      const tail = el.querySelector<HTMLElement>("[data-tail]");
      if (tail) tail.style.left = `calc(50% + ${Math.min(Math.max(head.x - x, -80), 80).toFixed(1)}px)`;
    };
    place(store.getState());
    return store.subscribe((s, prev) => {
      if (s.camera !== prev.camera || s.viewport !== prev.viewport || s.positions !== prev.positions) place(s);
    });
  }, [store, plate, mine]);
  if (rewinding) return null;
  return (
    <button
      ref={node}
      type="button"
      onClick={onDismiss}
      aria-live="polite"
      className="world-bubble pointer-events-auto fixed top-0 left-0 z-30 w-max max-w-[min(19rem,86vw)] rounded-3xl border-[3px] border-ink bg-cream px-3.5 py-2 text-left text-ink shadow-card will-change-transform"
    >
      <span className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-ink/55 uppercase">
        <Icon name="eye" className="size-3.5 shrink-0" /> {name}
      </span>
      <span className="mt-0.5 block text-sm leading-snug font-bold">{text}</span>
      <span
        data-tail
        aria-hidden="true"
        className="absolute top-full -mt-[3px] size-0 -translate-x-1/2 border-x-[9px] border-t-[11px] border-x-transparent border-t-cream"
        style={{ left: "50%" }}
      />
    </button>
  );
}
