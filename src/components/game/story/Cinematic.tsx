"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "../ui/Icon";

type Cut = { video: string; poster?: string };

/** Wider than it is tall: a laptop, a TV, a tablet or phone on its side. */
const SIDEWAYS = "(min-aspect-ratio: 1/1)";

function watchScreen(changed: () => void) {
  const query = window.matchMedia(SIDEWAYS);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

/**
 * A case's opening film, full screen. It starts on its own when the browser
 * allows sound; otherwise (iPhones, mostly) one big tap starts it. Skip is
 * always there, and the film ending moves on by itself. Around one table only
 * the host's phone has sound: the rest are `muted`, or the narrator echoes.
 *
 * Films can be shot twice: tall for a phone, and `wide` for any screen that is
 * wider than it is tall. Both cuts run to the same clock, so turning a phone
 * mid-film swaps the picture and carries on from the same moment.
 */
export function Cinematic({ video, poster, wide, muted = false, onDone }: Cut & { wide?: Cut; muted?: boolean; onDone: () => void }) {
  const film = useRef<HTMLVideoElement>(null);
  const reached = useRef(0);
  const [needsTap, setNeedsTap] = useState(false);
  const sideways = useSyncExternalStore(
    watchScreen,
    () => window.matchMedia(SIDEWAYS).matches,
    () => false,
  );
  const cut = wide && sideways ? wide : { video, poster };

  useEffect(() => {
    const player = film.current;
    if (!player) return;
    player.muted = muted;
    // After a swap of cuts, pick up where the other one had got to.
    if (reached.current > 0.2) player.currentTime = reached.current;
    player.play().catch(() => setNeedsTap(true));
  }, [muted, cut.video]);

  const start = () => {
    setNeedsTap(false);
    film.current?.play().catch(() => setNeedsTap(true));
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden bg-black" role="dialog" aria-modal aria-label="The case opens">
      {/* Where the film doesn't reach the edges, a blurred, dimmed copy fills in. */}
      {cut.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cut.poster} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
      )}
      <video
        ref={film}
        src={cut.video}
        poster={cut.poster}
        playsInline
        preload="auto"
        onTimeUpdate={(event) => {
          // A swap of cuts rewinds the player to zero for a moment; that isn't progress.
          if (event.currentTarget.currentTime > 0) reached.current = event.currentTarget.currentTime;
        }}
        onEnded={onDone}
        className="absolute inset-0 h-full w-full object-contain"
      />
      {muted && (
        <p className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-bold whitespace-nowrap text-cream/80">
          Sound is on the host&apos;s phone
        </p>
      )}
      {needsTap && (
        <button
          type="button"
          onClick={start}
          className="absolute inset-0 grid place-items-center bg-black/55"
          aria-label="Play the opening"
        >
          <span className="flex flex-col items-center gap-4">
            <span className="grid size-24 animate-pulse place-items-center rounded-full border-4 border-cream/80 text-cream">
              <Icon name="arrow" className="size-10" />
            </span>
            <span className="font-display text-2xl text-cream">Tap to open the case</span>
          </span>
        </button>
      )}
      <button
        type="button"
        onClick={onDone}
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 flex items-center gap-1.5 rounded-full border-2 border-cream/30 bg-black/40 px-4 py-1.5 text-sm font-extrabold text-cream/80 backdrop-blur hover:text-cream"
      >
        Skip <Icon name="skip" className="size-4" />
      </button>
    </div>
  );
}
