"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ShareButton } from "@/components/ui/ShareButton";
import { faq } from "@/data/faq";
import { castArt } from "@/lib/cast-art";
import { cx } from "@/lib/cx";

const CASES = [
  {
    id: "halden",
    code: "001",
    tag: "FREE",
    title: "The Last Message",
    place: "Halden Lab",
    accent: "#F2B33D",
    ink: "#1B1F3B",
    rot: "-rotate-3",
    lore: "Rain drums on the skylights while the HALO prototype vanishes before tomorrow's demo.",
    film: "/cinematics/case-001-wide.mp4",
    poster: "/cinematics/case-001-wide.jpg",
    href: "/new/case-001",
    cta: "Step into Case 001 (Free)",
    cast: [
      { key: "c001-priya", name: "Priya" },
      { key: "c001-squires", name: "Squires" },
      { key: "c001-ozzy", name: "Ozzy" },
      { key: "c001-rena", name: "Rena" },
    ],
  },
  {
    id: "knht",
    code: "002",
    tag: "RADIO",
    title: "Dead Air",
    place: "KNHT 99.1 FM",
    accent: "#3FB8AF",
    ink: "#1B1F3B",
    rot: "rotate-2",
    lore: "Nine minutes of midnight silence on air — when the red light returns, £5,000 is gone.",
    film: "/cinematics/case-002-wide.mp4",
    poster: "/cinematics/case-002-wide.jpg",
    href: "/host?case=case-002",
    cta: "Visit KNHT 99.1 FM",
    cast: [
      { key: "c002-vince", name: "Vince" },
      { key: "c002-tess", name: "Tess" },
      { key: "c002-gus", name: "Gus" },
      { key: "c002-darla", name: "Darla" },
    ],
  },
  {
    id: "maison",
    code: "003",
    tag: "BISTRO",
    title: "The Last Course",
    place: "Maison Lune",
    accent: "#EF5B5B",
    ink: "#FFF4E0",
    rot: "-rotate-2",
    lore: "A feared restaurant critic collapses right after dessert. Four people touched that plate.",
    film: "/cinematics/case-003-wide.mp4",
    poster: "/cinematics/case-003-wide.jpg",
    href: "/host?case=case-003",
    cta: "Visit Maison Lune",
    cast: [
      { key: "c003-amelie", name: "Amélie" },
      { key: "c003-bertrand", name: "Bertrand" },
      { key: "c003-olu", name: "Olu" },
      { key: "c003-ruth", name: "Ruth" },
    ],
  },
  {
    id: "pinecrest",
    code: "004",
    tag: "LODGE",
    title: "Snowed In",
    place: "Pinecrest Lodge",
    accent: "#9B87F5",
    ink: "#1B1F3B",
    rot: "rotate-3",
    lore: "Power dies for two minutes in a snowstorm — a priceless diamond vanishes inside the lodge.",
    film: "/cinematics/case-004-wide.mp4",
    poster: "/cinematics/case-004-wide.jpg",
    href: "/host?case=case-004",
    cta: "Visit Pinecrest Lodge",
    cast: [
      { key: "c004-otto", name: "Otto" },
      { key: "c004-lily", name: "Lily" },
      { key: "c004-reginald", name: "Reginald" },
      { key: "c004-greta", name: "Greta" },
    ],
  },
] as const;

export function CaseRibbonFlow({ play }: { play: { href: string; label: string } }) {
  const [idx, setIdx] = useState(0);
  const [rattled, setRattled] = useState<Record<string, boolean>>({});
  const [filmIdx, setFilmIdx] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const active = CASES[idx] ?? CASES[0];
  const film = filmIdx !== null ? CASES[filmIdx] : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <div className="relative overflow-hidden bg-night text-cream">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ==================== FANNED CASE TICKET RIBBON ==================== */}
      <section
        id="cases"
        className="relative px-4 pt-12 pb-20 sm:px-6 sm:pb-24"
        style={{
          background:
            "radial-gradient(circle at 20% 35%, #2D2663 0%, transparent 48%), radial-gradient(circle at 82% 65%, #1D4B59 0%, transparent 45%), #12152B",
        }}
      >
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <span className="inline-block rotate-1 rounded-full border-[3px] border-ink bg-teal px-4 py-1 font-mono text-xs font-black text-ink uppercase shadow-[0_4px_0_#1B1F3B]">
              4 FULL MYSTERY NIGHTS
            </span>
            <h2 className="mt-4 font-display text-4xl leading-none uppercase sm:text-6xl [text-shadow:0_5px_0_#1B1F3B]">
              Pick Your Case Ticket
            </h2>
          </div>

          {/* Fanned Tilted Ticket Row (NOT a boxy grid!) */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {CASES.map((c, i) => {
              const on = i === idx;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={cx(
                    "cursor-pointer rounded-full border-[3px] border-ink px-5 py-3 font-display text-sm transition sm:text-base",
                    c.rot,
                    on
                      ? "-translate-y-2 scale-105 rotate-0 shadow-[0_7px_0_#1B1F3B]"
                      : "bg-dusk text-cream/85 shadow-[0_4px_0_#1B1F3B] hover:-translate-y-1",
                  )}
                  style={on ? { backgroundColor: c.accent, color: c.ink } : undefined}
                >
                  <span className="mr-1.5 font-mono text-xs font-black opacity-75">#{c.code}</span>
                  {c.place}
                  <span className="ml-2 rounded-full border border-ink bg-cream px-2 py-0.5 font-mono text-[10px] font-black text-ink">
                    {c.tag}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Flowing Organic Spotlight Pill + Peeking Rattlable Suspects */}
          <div
            className="relative mx-auto mt-10 max-w-4xl rounded-[2.6rem] border-[4px] border-ink p-6 shadow-[0_10px_0_#1B1F3B] transition-colors duration-200 sm:p-8"
            style={{ backgroundColor: active.accent, color: active.ink }}
          >
            <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
              <div className="flex-1 text-center md:text-left">
                <span className="inline-block rounded-full border-2 border-ink bg-ink px-3 py-0.5 font-mono text-xs font-black text-cream uppercase">
                  CASE {active.code} · {active.place}
                </span>
                <h3 className="mt-2 font-display text-3xl leading-none uppercase sm:text-5xl">
                  {active.title}
                </h3>
                <p className="mt-3 max-w-lg text-base leading-relaxed font-extrabold">{active.lore}</p>

                <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
                  <Link
                    href={active.id === "halden" ? play.href : active.href}
                    className="inline-flex min-h-[50px] items-center rounded-full border-[3px] border-ink bg-ink px-6 py-2.5 font-display text-base text-cream shadow-[0_4px_0_#12152B] transition hover:-translate-y-0.5"
                  >
                    {active.cta} →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setFilmIdx(idx)}
                    className="inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full border-[3px] border-ink bg-cream px-5 py-2.5 font-display text-sm text-ink shadow-[0_4px_0_#1B1F3B] transition hover:-translate-y-0.5"
                  >
                    ▶ Opening Film
                  </button>
                </div>
              </div>

              {/* 4 Floating Round Suspect Pucks (Tap to Rattle!) */}
              <div className="flex flex-col items-center">
                <span className="mb-2 font-mono text-[10px] font-black tracking-wider uppercase opacity-80">
                  TAP ANY SUSPECT TO RATTLE
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {active.cast.map((p, i) => {
                    const isShocked = Boolean(rattled[p.key]);
                    const art = castArt[p.key]?.[isShocked ? "shocked" : "idle"];
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setRattled((r) => ({ ...r, [p.key]: !r[p.key] }))}
                        className={cx(
                          "flex cursor-pointer flex-col items-center rounded-3xl border-[3px] border-ink bg-cream p-2.5 text-ink shadow-[0_4px_0_#1B1F3B] transition hover:-translate-y-1",
                          i % 2 === 0 ? "-rotate-2" : "rotate-2",
                          isShocked && "bg-coral/25",
                        )}
                      >
                        {art && (
                          <Image src={art} alt={p.name} sizes="64px" className="size-14 object-contain" />
                        )}
                        <span className="mt-1 font-display text-xs leading-none">
                          {isShocked ? "Rattled!" : p.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FLOWING FAQ PILLS + FINAL LAUNCH WAVE ==================== */}
      <section id="questions" className="relative bg-mustard px-4 pt-16 pb-20 text-ink sm:px-6">
        <svg
          aria-hidden
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 right-0 left-0 h-12 w-full -translate-y-[98%]"
        >
          <path d="M0,40 C480,-10 960,80 1440,25 L1440,70 L0,70 Z" fill="#F2B33D" />
        </svg>

        <div className="mx-auto max-w-4xl">
          <h2 className="text-center font-display text-4xl leading-none uppercase sm:text-5xl">
            Quick Questions
          </h2>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {faq.map((item, i) => {
              const open = openFaq === i;
              return (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => setOpenFaq(open ? null : i)}
                  aria-expanded={open}
                  className={cx(
                    "cursor-pointer rounded-3xl border-[3px] border-ink px-5 py-3 text-left transition",
                    open
                      ? "w-full bg-cream shadow-[0_6px_0_#1B1F3B]"
                      : "bg-cream/85 shadow-[0_4px_0_#1B1F3B] hover:-translate-y-0.5 hover:bg-cream",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-base sm:text-lg">{item.q}</span>
                    <span className="font-display text-lg">{open ? "−" : "+"}</span>
                  </div>
                  {open && <p className="mt-2 text-sm leading-relaxed font-bold text-ink/80">{item.a}</p>}
                </button>
              );
            })}
          </div>

          <div className="mt-14 text-center">
            <h2 className="font-display text-4xl leading-none uppercase sm:text-6xl">
              Gather Your Group.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-lg font-extrabold text-ink/85">
              One link. Up to four detectives. A liar you can only catch together.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href={play.href}
                className="inline-flex min-h-[56px] items-center rounded-full border-[3px] border-ink bg-coral px-8 py-3 font-display text-lg text-cream shadow-[0_6px_0_#1B1F3B,inset_0_-4px_0_#C94545] transition hover:-translate-y-1"
              >
                {play.label} →
              </Link>
              <ShareButton message="Need detectives for a mystery night. You in?" />
            </div>
          </div>
        </div>
      </section>

      {/* Per-case film modal */}
      {film && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${film.title} opening film`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-4 backdrop-blur-sm"
          onClick={() => setFilmIdx(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border-[4px] border-ink bg-black shadow-[0_10px_0_#F2B33D]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFilmIdx(null)}
              aria-label="Close film"
              className="absolute top-3 right-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full border-[3px] border-ink bg-mustard text-xl font-black text-ink hover:bg-cream"
            >
              ×
            </button>
            <video
              src={film.film}
              poster={film.poster}
              controls
              autoPlay
              playsInline
              className="aspect-video w-full bg-black object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
