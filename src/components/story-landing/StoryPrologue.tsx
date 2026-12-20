"use client";

import Image from "next/image";
import { useState } from "react";
import samArt from "@/assets/art/detectives/sam.webp";
import meiArt from "@/assets/art/detectives/mei.webp";
import aliArt from "@/assets/art/detectives/ali.webp";
import joArt from "@/assets/art/detectives/jo.webp";
import { ButtonLink } from "@/components/ui/Button";
import { sceneArt } from "@/lib/art";
import { cx } from "@/lib/cx";

const CREW = [
  {
    id: "sam",
    name: "Sam",
    role: "Interviewer",
    bg: "#F2B33D",
    stripe: "#FFD16B",
    img: samArt,
    line: "\"People always tell on themselves when they pause half a second too long.\"",
  },
  {
    id: "mei",
    name: "Mei",
    role: "Photographer",
    bg: "#EF5B5B",
    stripe: "#FF8484",
    img: meiArt,
    line: "\"Everyone looks at the victim. I look at the clock in the corner of the frame.\"",
  },
  {
    id: "ali",
    name: "Ali",
    role: "Archivist",
    bg: "#9B87F5",
    stripe: "#B9AAFF",
    img: aliArt,
    line: "\"Give me three receipts and a damp napkin. I'll draw you the whole midnight.\"",
  },
  {
    id: "jo",
    name: "Jo",
    role: "Tech",
    bg: "#3FB8AF",
    stripe: "#6EDBD3",
    img: joArt,
    line: "\"Witnesses forget things. Badge readers never forget a single swipe.\"",
  },
] as const;

export function StoryPrologue({ play }: { play: { href: string; label: string } }) {
  const [active, setActive] = useState<(typeof CREW)[number]["id"]>("sam");
  const [filmOpen, setFilmOpen] = useState(false);
  const current = CREW.find((d) => d.id === active) ?? CREW[0];

  return (
    <section
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden px-4 pt-24 pb-16 sm:px-6 sm:pt-28"
      style={{
        background: "linear-gradient(155deg, #171C3B 0%, #242B58 52%, #382654 100%)",
      }}
    >
      {/* Subtle comic halftone dot texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage: "radial-gradient(#F8F1E1 1.4px, transparent 1.4px)",
          backgroundSize: "18px 18px",
        }}
      />

      {/* Glowing moon + layered skyline silhouettes */}
      <div aria-hidden className="pointer-events-none absolute top-14 right-[6%] w-20 sm:top-20 sm:w-28">
        <Image src={sceneArt.moon} alt="" sizes="112px" className="h-auto w-full drop-shadow-[0_0_32px_rgba(242,179,61,0.45)]" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 opacity-35">
        <Image src={sceneArt.cityBack} alt="" sizes="100vw" className="h-auto w-full object-cover object-bottom" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 opacity-65">
        <Image src={sceneArt.cityFront} alt="" sizes="100vw" className="h-auto w-full object-cover object-bottom" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1B1F3B] to-transparent" />

      {/* Main comic-cover hero */}
      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1.08fr)]">
        {/* Left: Giant punchy graphic-novel headline */}
        <div className="text-center lg:text-left">
          <p className="inline-flex -rotate-2 items-center gap-2 rounded-full border-[3px] border-ink bg-[#3FB8AF] px-4 py-1 text-xs font-black tracking-[0.18em] text-ink uppercase shadow-[4px_4px_0_#1B1F3B]">
            Episode 01 · After Midnight
          </p>

          <h1 className="mt-5 font-display text-[clamp(3rem,6vw,5.25rem)] leading-[0.94] tracking-tight text-[#FFF6E2] uppercase [text-shadow:0_5px_0_#1B1F3B]">
            The City Sleeps.
            <span className="mt-1 block text-[#F2B33D]">
              Four Friends Don&apos;t.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed font-bold text-[#FFF6E2]/90 sm:text-lg lg:mx-0">
            Four amateur detectives. Four hand-painted cutaway buildings. Split the clues across 2–4 phones and catch the liar together — straight in your browser.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
            <ButtonLink href={play.href} variant="coral">
              Step into Case 001 (Free)
            </ButtonLink>
            <button
              type="button"
              onClick={() => setFilmOpen(true)}
              className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full border-[3px] border-ink bg-[#F2B33D] px-5 py-2.5 text-base font-black text-ink shadow-[4px_4px_0_#1B1F3B] transition hover:-translate-y-0.5 hover:bg-[#ffcb63]"
            >
              <span className="grid size-6 place-items-center rounded-full border-2 border-ink bg-[#FFF6E2] pl-0.5 text-[0.65rem] text-ink">
                ▶
              </span>
              Watch the 25s opening film
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm font-extrabold text-[#FFF6E2]/80 lg:justify-start">
            <span className="rounded-full border-2 border-[#FFF6E2]/30 bg-[#1B1F3B]/70 px-3 py-0.5">2–4 players</span>
            <span className="rounded-full border-2 border-[#FFF6E2]/30 bg-[#1B1F3B]/70 px-3 py-0.5">No app or sign-up</span>
            <a href="#midnight-map" className="text-[#F2B33D] underline decoration-[#F2B33D]/60 underline-offset-4 hover:text-[#FFF6E2]">
              Explore the 4 Buildings ↓
            </a>
          </div>
        </div>

        {/* Right: Sunlit cream comic-panel stage with color-coded crew */}
        <div className="relative mx-auto w-full max-w-xl">
          {/* Comic panel card */}
          <div className="relative overflow-hidden rounded-[2rem] border-[4px] border-ink bg-[#FFF6E2] p-5 pb-0 shadow-[10px_10px_0_#1B1F3B] sm:p-6 sm:pb-0">
            {/* Corner episode tag */}
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg border-2 border-ink bg-[#EF5B5B] px-2.5 py-0.5 text-[0.7rem] font-black tracking-[0.14em] text-[#FFF6E2] uppercase">
                Meet the Crew
              </span>
              <span className="text-xs font-extrabold text-ink/60">
                Tap a detective →
              </span>
            </div>

            {/* Color-matched comic speech bubble */}
            <div
              key={current.id}
              role="status"
              aria-live="polite"
              className="relative z-20 mt-4 rounded-2xl border-[3px] border-ink px-5 py-3.5 text-center text-ink shadow-[4px_4px_0_#1B1F3B] transition-colors duration-200"
              style={{ backgroundColor: current.bg }}
            >
              <p className="text-[0.7rem] font-black tracking-[0.16em] uppercase text-ink/80">
                {current.name} · {current.role}
              </p>
              <p className="mt-1 text-base leading-snug font-extrabold text-ink sm:text-lg">
                {current.line}
              </p>
            </div>

            {/* Four detectives standing on vibrant striped floor */}
            <div className="relative mt-4 grid grid-cols-4 items-end gap-1 pt-2 sm:gap-2">
              {CREW.map((d) => {
                const on = d.id === active;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActive(d.id)}
                    aria-pressed={on}
                    className={cx(
                      "group relative flex flex-col items-center pb-3 transition duration-200 focus-visible:outline-2 focus-visible:outline-ink",
                      on ? "-translate-y-2.5 scale-[1.06]" : "opacity-85 hover:-translate-y-1 hover:opacity-100",
                    )}
                  >
                    <Image
                      src={d.img}
                      alt={`${d.name}, ${d.role}`}
                      sizes="130px"
                      className="h-auto w-full drop-shadow-[0_6px_0_rgba(27,31,59,0.22)]"
                    />
                    <span
                      className={cx(
                        "mt-1 rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-black text-ink transition",
                        on ? "shadow-[2px_2px_0_#1B1F3B]" : "bg-[#FFF6E2]",
                      )}
                      style={on ? { backgroundColor: d.bg } : undefined}
                    >
                      {d.name}
                    </span>
                  </button>
                );
              })}
              {/* Vibrant color-blocked floor stripe behind feet */}
              <div aria-hidden className="pointer-events-none absolute inset-x-[-2rem] bottom-0 -z-10 grid h-14 grid-cols-4 border-t-[3px] border-ink">
                {CREW.map((d) => (
                  <span key={d.id} style={{ backgroundColor: d.stripe }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Opening film modal */}
      {filmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Case 001 opening film"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F3B]/90 p-4 backdrop-blur-sm"
          onClick={() => setFilmOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border-[4px] border-ink bg-[#0E101E] shadow-[10px_10px_0_#F2B33D]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFilmOpen(false)}
              aria-label="Close film"
              className="absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-full border-[3px] border-ink bg-[#F2B33D] text-xl font-black text-ink hover:bg-[#FFF6E2]"
            >
              ×
            </button>
            <video
              src="/cinematics/case-001-wide.mp4"
              poster="/cinematics/case-001-wide.jpg"
              controls
              autoPlay
              playsInline
              className="aspect-video w-full bg-black object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
