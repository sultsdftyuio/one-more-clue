"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button, buttonClass } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import type { PlayerView } from "@/lib/game/engine";
import type { Act } from "../context";
import { VoiceControl } from "../live/VoiceControl";
import { Icon } from "../ui/Icon";
import { SeatRow, SoundSwitches, Trailer, useCheerBursts } from "./parts";

const SCREENS = [
  { mode: "together", label: "One screen", note: "Same room. The film and music play on your device, so nothing echoes." },
  { mode: "remote", label: "Every phone", note: "Apart. Everyone watches on their own screen, with voice chat." },
] as const;

const THUMB_PX = 52;

/**
 * Horizontal start control: slide right to dim the house lights and roll the film.
 * Half a slide springs back so nobody starts early by brushing the screen; keyboards
 * can trigger it with Enter, Space, or ArrowRight.
 */
function SlideToStart({
  enabled,
  needed,
  starts,
  onRoll,
}: {
  enabled: boolean;
  needed: number;
  starts: string;
  onRoll: () => Promise<boolean>;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [max, setMax] = useState(220);
  const [dragging, setDragging] = useState(false);
  const [rolling, setRolling] = useState(false);
  const drag = useRef<{ startX: number; base: number; limit: number } | null>(null);
  const progress = max > 0 ? Math.min(1, Math.max(0, x / max)) : 0;

  const measure = () => {
    const w = trackRef.current?.clientWidth ?? 280;
    const limit = Math.max(120, w - THUMB_PX - 12);
    setMax(limit);
    return limit;
  };

  const roll = async (limit = max) => {
    setX(limit);
    setRolling(true);
    if (!(await onRoll())) {
      setRolling(false);
      setX(0);
    }
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!enabled || rolling) return;
    const limit = measure();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, base: x, limit };
    setDragging(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const next = Math.min(drag.current.limit, Math.max(0, drag.current.base + e.clientX - drag.current.startX));
    setX(next);
  };
  const up = () => {
    if (!drag.current) return;
    const { limit } = drag.current;
    drag.current = null;
    setDragging(false);
    if (x / limit > 0.76) void roll(limit);
    else setX(0);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!enabled || rolling) return;
    const limit = measure();
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void roll(limit);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(limit, x + limit / 3);
      if (next >= limit * 0.95) void roll(limit);
      else setX(next);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setX(Math.max(0, x - limit / 3));
    }
  };

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-10 bg-black" style={{ opacity: progress * 0.55 }} />
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0b0d12]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <div className="mx-auto max-w-xl lg:max-w-none">
          <div
            ref={trackRef}
            className={cx(
              "relative flex h-16 items-center overflow-hidden rounded-full border-2 p-1.5 select-none",
              enabled ? "border-mustard/50 bg-[#151922] shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)]" : "border-white/10 bg-white/[0.04]",
            )}
          >
            {enabled && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 bg-mustard/20"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            )}

            {enabled ? (
              <>
                <p
                  aria-hidden
                  className="pointer-events-none w-full pr-4 pl-14 text-center font-display text-lg tracking-wide text-cream sm:text-xl"
                  style={{ opacity: Math.max(0.2, 1 - progress * 1.15) }}
                >
                  {rolling ? "Rolling the film…" : "Slide to roll the film"}
                </p>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Slide to roll the film and start the case"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                  onPointerDown={down}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                  onKeyDown={key}
                  className={cx(
                    "absolute top-1.5 left-1.5 grid size-[52px] touch-none place-items-center rounded-full border-[3px] border-ink bg-mustard text-ink shadow-pop-sm outline-offset-4",
                    "cursor-grab active:cursor-grabbing",
                    !dragging && "transition-transform duration-300 ease-[cubic-bezier(0.3,1.4,0.6,1)]",
                  )}
                  style={{ transform: `translateX(${x}px)` }}
                >
                  <Icon name="play" className="size-6" />
                </div>
              </>
            ) : (
              <p className="flex w-full items-center justify-center gap-2 text-sm font-extrabold text-cream/55 sm:text-base">
                <Icon name="lock" className="size-4 shrink-0 text-cream/45" />
                Need {needed} more to start
              </p>
            )}
          </div>
          <p className="mt-2 hidden text-center text-xs font-bold text-cream/55 lg:block">
            {enabled ? `The lights dim and ${starts}.` : `Invite ${needed === 1 ? "one more friend" : `${needed} more friends`} to unlock.`}
          </p>
        </div>
      </div>
    </>
  );
}

/**
 * The host's cinema lobby: whole vertical trailer over a blurred poster, big letter-tile
 * room code in one "Invite your team" card, dashed "+ Invite" seats with × on guest seats,
 * quiet sound pills, and a horizontal "Slide to roll the film" start bar.
 */
export function Booth({
  view,
  act,
  busy,
  onShare,
  onCopy,
  copied,
  onStart,
  nameSlot,
}: {
  view: PlayerView;
  act: Act;
  busy: boolean;
  onShare: () => void;
  onCopy: () => void;
  copied: boolean;
  onStart: () => Promise<boolean>;
  nameSlot: React.ReactNode;
}) {
  const { bursts } = useCheerBursts(view);
  const count = view.players.length;
  const needed = Math.max(0, view.case.minPlayers - count);
  const screen = SCREENS.find((s) => s.mode === view.mode)!;
  const starts = !view.case.cinematic
    ? "the story starts on every screen"
    : view.mode === "together"
      ? "the film starts on your screen"
      : "the film starts on every phone";

  return (
    <div className="min-h-[100svh] bg-[#0b0d12]">
      <div className="mx-auto max-w-xl px-4 pt-5 pb-32 lg:max-w-6xl lg:px-8 lg:pt-8 lg:pb-14">
        <header className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-[0.2em] text-mustard uppercase">{view.case.code}</p>
            <h1 className="truncate font-display text-2xl sm:text-3xl">{view.case.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-cream/70">
            {nameSlot}
            <button type="button" onClick={() => act({ type: "leave" })} className="min-h-[40px] font-extrabold text-cream/50 hover:text-cream">
              Leave
            </button>
          </div>
        </header>

        {/* On phones, the invite card comes first; on laptops, trailer + seats sit left and controls right. */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Left column on laptop (second on phones): full vertical trailer + audience seats */}
          <div className="order-2 grid content-start gap-5 lg:order-1 lg:col-span-7">
            <section aria-label="Cinema screen and seats" className="overflow-hidden rounded-3xl border-2 border-white/10 bg-[#11151d] p-4 sm:p-5">
              <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-white/10 sm:h-80">
                <Trailer view={view} />
                <span className="absolute top-3 left-3 z-[2] rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-extrabold text-cream/90">
                  Opening trailer
                </span>
              </div>
              <div className="mt-8 px-1 sm:px-3">
                <SeatRow
                  view={view}
                  bursts={bursts}
                  freeLabel="+ Invite"
                  onSeat={() => onShare()}
                  onKick={(playerId) => void act({ type: "kick", playerId })}
                />
                <p className="mt-3 text-center text-xs font-bold text-cream/55">
                  {count} of {view.case.maxPlayers} detectives seated
                </p>
              </div>
            </section>
          </div>

          {/* Right column on laptop (first on phones): Invite card, screen mode, quiet sound switches, Slide to start */}
          <div className="order-1 grid content-start gap-5 lg:order-2 lg:col-span-5">
            <section aria-label="Invite your team" className="rounded-3xl border-2 border-white/10 bg-[#131720] p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl">Invite your team</h2>
                <span className="text-xs font-bold text-cream/55">2–{view.case.maxPlayers} players</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-cream/65">Share the ticket link, or enter the room code:</p>

              <div className="mt-3 flex justify-center gap-2" aria-label={`Room code ${view.code}`}>
                {view.code.split("").map((ch, i) => (
                  <span
                    key={i}
                    className="grid h-14 w-12 place-items-center rounded-2xl border-[3px] border-ink bg-cream font-mono text-2xl font-black text-ink shadow-pop-sm sm:h-16 sm:w-14 sm:text-3xl"
                  >
                    {ch}
                  </span>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={onShare} className={buttonClass("primary", "justify-center px-3 py-2.5 text-sm whitespace-nowrap sm:px-4 sm:text-base")}>
                  <Icon name="share" className="size-4 shrink-0" /> Send invite
                </button>
                <button type="button" onClick={onCopy} className={buttonClass("secondary", "justify-center px-3 py-2.5 text-sm whitespace-nowrap sm:px-4 sm:text-base")}>
                  {copied ? "Copied!" : "Copy link"}
                </button>
              </div>
            </section>

            <section aria-label="The screen" className="rounded-3xl border-2 border-white/10 bg-[#131720] p-4 sm:p-5">
              <h2 className="font-display text-lg">Where&apos;s the screen?</h2>
              <div role="radiogroup" aria-label="Where's the screen?" className="mt-2.5 grid grid-cols-2 gap-2">
                {SCREENS.map((s) => {
                  const on = view.mode === s.mode;
                  return (
                    <button
                      key={s.mode}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={busy}
                      onClick={() => !on && act({ type: "setMode", mode: s.mode })}
                      className={cx(
                        "flex min-h-[46px] items-center gap-2 rounded-xl border-2 px-3 text-left text-sm font-extrabold disabled:opacity-60",
                        on ? "border-mustard bg-mustard/10 text-cream" : "border-white/10 text-cream/70 hover:border-white/25",
                      )}
                    >
                      <span className={cx("size-3 shrink-0 rounded-full", on ? "bg-mustard" : "bg-white/20")} />
                      {s.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs font-bold text-cream/60">{screen.note}</p>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <SoundSwitches />
                {view.mode === "remote" && <VoiceControl compact />}
              </div>
            </section>

            {view.testBots && count < view.case.maxPlayers && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-white/15 px-4 py-3">
                <Button variant="secondary" className="px-4 py-2 text-sm" disabled={busy} onClick={() => act({ type: "addBot" })}>
                  <Icon name="robot" className="size-4" /> Add a test bot
                </Button>
                <p className="text-xs font-bold text-cream/50">Local / preview builds</p>
              </div>
            )}

            <SlideToStart enabled={needed === 0 && !busy} needed={needed} starts={starts} onRoll={onStart} />
          </div>
        </div>
      </div>
    </div>
  );
}
