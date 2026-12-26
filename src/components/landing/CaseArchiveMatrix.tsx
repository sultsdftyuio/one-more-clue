"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { castArt } from "@/lib/cast-art";
import { cx } from "@/lib/cx";

type CaseEntry = {
  id: string;
  code: string;
  title: string;
  building: string;
  badge: string;
  time: string;
  weather: string;
  accent: string;
  inkOnAccent: string;
  lore: string;
  film: string;
  filmPoster: string;
  href: string;
  cta: string;
  rooms: { name: string; note: string }[];
  cast: { key: string; name: string; role: string; blurb: string }[];
};

const CASES: CaseEntry[] = [
  {
    id: "halden",
    code: "CASE 001",
    title: "The Last Message",
    building: "Halden Innovation Building",
    badge: "FREE TO PLAY",
    time: "12:40 AM",
    weather: "🌧️ RAIN",
    accent: "#F2B33D",
    inkOnAccent: "#1B1F3B",
    lore: "Rain drums on the skylights while the HALO prototype vanishes before tomorrow's demo. A message blames its creator — except the clock in the corner disagrees.",
    film: "/cinematics/case-001-wide.mp4",
    filmPoster: "/cinematics/case-001-wide.jpg",
    href: "/new/case-001",
    cta: "Step into Halden Lab (Free)",
    rooms: [
      { name: "Lab 4", note: "Cabinet B sits open under humming strip lights. Somebody stayed late." },
      { name: "Security", note: "Six glowing screens, cold pizza, and a clipboard missing one quiet round." },
      { name: "Lobby", note: "Warm bulbs over reception and the switchback stairs up to Lab 4." },
      { name: "North Gate", note: "Barrier arm sits quiet in the rain — the plate camera never blinks." },
    ],
    cast: [
      { key: "c001-priya", name: "Priya Tran", role: "PhD researcher", blurb: "Built HALO. Hasn't slept properly in a month." },
      { key: "c001-squires", name: "Prof. Squires", role: "Lab director", blurb: "Needs tomorrow's investor demo to go perfectly." },
      { key: "c001-ozzy", name: "Ozzy Reyes", role: "Night security", blurb: "Knows every corridor, and every football score." },
      { key: "c001-rena", name: "Rena Voss", role: "Visiting engineer", blurb: "Here from Northgate Capital. New tonight." },
    ],
  },
  {
    id: "knht",
    code: "CASE 002",
    title: "Dead Air",
    building: "KNHT 99.1 FM",
    badge: "RADIO STATION",
    time: "12:15 AM",
    weather: "📻 STATIC",
    accent: "#3FB8AF",
    inkOnAccent: "#1B1F3B",
    lore: "Just after midnight, the city's favourite late-night show drops into nine minutes of silence. When the red light flickers back on, a £5,000 jackpot envelope is gone.",
    film: "/cinematics/case-002-wide.mp4",
    filmPoster: "/cinematics/case-002-wide.jpg",
    href: "/host?case=case-002",
    cta: "Visit KNHT 99.1 FM",
    rooms: [
      { name: "Studio A", note: "The red ON AIR box glows stubbornly over silent faders and cold coffee." },
      { name: "Control Room", note: "Reel-to-reel safety tapes and transmitter racks log every mute press." },
      { name: "Green Room", note: "Velvet sofa, steaming kettle, and a glowing phone left face-up." },
      { name: "Car Park", note: "One parked sedan beneath a sodium lamp — watched by a pole camera." },
    ],
    cast: [
      { key: "c002-vince", name: "Vince Valentine", role: "Late-night host", blurb: "The voice of Night Owls. Loves an audience." },
      { key: "c002-tess", name: "Tess Okoye", role: "Producer", blurb: "Runs the show from control. Panics quietly." },
      { key: "c002-gus", name: "Gus Marley", role: "Night engineer", blurb: "Keeps the station on air. Takes smoke breaks." },
      { key: "c002-darla", name: "Darla Kingsley", role: "Midnight DJ", blurb: "Wants Vince's slot, and says so openly." },
    ],
  },
  {
    id: "maison",
    code: "CASE 003",
    title: "The Last Course",
    building: "Maison Lune",
    badge: "PARISIAN BISTRO",
    time: "9:45 PM",
    weather: "🕯️ STEAM",
    accent: "#EF5B5B",
    inkOnAccent: "#FFF4E0",
    lore: "Beneath brass heat lamps and candlelight, the most feared restaurant critic in the country collapses right after dessert. Upstairs, four people touched that plate.",
    film: "/cinematics/case-003-wide.mp4",
    filmPoster: "/cinematics/case-003-wide.jpg",
    href: "/host?case=case-003",
    cta: "Visit Maison Lune",
    rooms: [
      { name: "Pastry", note: "Still warm with vanilla, a glass cloche on marble, copper pans overhead." },
      { name: "The Pass", note: "Three brass heat lamps hum over dangling tickets and a kitchen cam." },
      { name: "Table 1", note: "Beeswax candle still flickers beside a half-finished glass of Burgundy." },
      { name: "Cellar Bar", note: "Dusty bottles glow behind the espresso machine and an open bar laptop." },
    ],
    cast: [
      { key: "c003-amelie", name: "Amélie Duret", role: "Head chef", blurb: "Perfectionist. Tonight's review makes or breaks her." },
      { key: "c003-bertrand", name: "Bertrand Carré", role: "Owner", blurb: "Tastes the chocolate course every single night." },
      { key: "c003-olu", name: "Olu Bello", role: "Sommelier", blurb: "Charm and a habit of tidying others' work." },
      { key: "c003-ruth", name: "Ruth Vale", role: "Pastry chef", blurb: "Twelve years of desserts. Every chocolate course is hers." },
    ],
  },
  {
    id: "pinecrest",
    code: "CASE 004",
    title: "Snowed In",
    building: "Pinecrest Lodge",
    badge: "ALPINE LODGE",
    time: "12:20 AM",
    weather: "❄️ SNOW",
    accent: "#9B87F5",
    inkOnAccent: "#1B1F3B",
    lore: "Snow stopped falling at 11:30, sealing the mountain in silence. At midnight the lights die for two minutes — and a priceless diamond vanishes without leaving the lodge.",
    film: "/cinematics/case-004-wide.mp4",
    filmPoster: "/cinematics/case-004-wide.jpg",
    href: "/host?case=case-004",
    cta: "Visit Pinecrest Lodge",
    rooms: [
      { name: "Lounge", note: "Crackling birch logs, red plaid curtains, and an empty display case." },
      { name: "Boot Room", note: "Winter parkas, skis, brass keycard tags, and damp boots drying." },
      { name: "Breaker Room", note: "Nine heavy fuse switches and faint wet boot prints by the back door." },
      { name: "Snowman", note: "Not a flake falling now — just a calm garden snowman staring back." },
    ],
    cast: [
      { key: "c004-otto", name: "Otto Brennan", role: "Lodge owner", blurb: "Your host. Very keen on comfort and fireplaces." },
      { key: "c004-lily", name: "Lily Ashford", role: "Guest & niece", blurb: "Nervous. Films everything on her phone." },
      { key: "c004-reginald", name: "Sir Reginald Pike", role: "Auctioneer", blurb: "Selling the diamond at ten. Holds a case key." },
      { key: "c004-greta", name: "Greta Holm", role: "Mountain guide", blurb: "Runs the ski trips. Has a master keycard." },
    ],
  },
];

export function CaseArchiveMatrix({ play }: { play: { href: string; label: string } }) {
  const [caseIdx, setCaseIdx] = useState(0);
  const [roomIdx, setRoomIdx] = useState(0);
  const [rattled, setRattled] = useState<Record<string, boolean>>({});
  const [filmCase, setFilmCase] = useState<CaseEntry | null>(null);

  const active = CASES[caseIdx] ?? CASES[0];
  const activeRoom = active.rooms[roomIdx] ?? active.rooms[0];

  const selectCase = (idx: number) => {
    setCaseIdx(idx);
    setRoomIdx(0);
  };

  return (
    <section id="cases" className="bg-ink pb-3 text-ink">
      <div className="mx-auto max-w-[1440px] px-3">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">

          {/* LEFT RAIL (3 cols): 4 Colorful Case Dossier Tabs */}
          <div className="flex flex-col gap-2.5 rounded-[1.5rem] border-[4px] border-ink bg-dusk p-3.5 shadow-[0_6px_0_#12152B] lg:col-span-3">
            <div className="px-1 font-mono text-xs font-black tracking-wider text-moon uppercase">
              🗂️ 4 MYSTERY FILES
            </div>
            {CASES.map((c, idx) => {
              const on = idx === caseIdx;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectCase(idx)}
                  className={cx(
                    "cursor-pointer rounded-2xl border-[3px] border-ink p-3 text-left transition",
                    on
                      ? "-translate-y-0.5 shadow-[0_4px_0_#12152B]"
                      : "bg-night text-cream/85 hover:bg-ink",
                  )}
                  style={on ? { backgroundColor: c.accent, color: c.inkOnAccent } : undefined}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase">
                    <span>{c.code}</span>
                    <span>{c.weather}</span>
                  </div>
                  <div className="mt-0.5 font-display text-lg leading-tight">{c.title}</div>
                  <div className={cx("mt-0.5 text-xs font-bold", on ? "opacity-85" : "text-cream/60")}>
                    {c.building} · {c.badge}
                  </div>
                </button>
              );
            })}
          </div>

          {/* CENTER DOSSIER (5 cols): Color-Morphing Case Spec UI + Room Chips */}
          <div
            className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink p-5 shadow-[0_6px_0_#12152B] transition-colors duration-200 sm:p-6 lg:col-span-5"
            style={{ backgroundColor: active.accent, color: active.inkOnAccent }}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg border-2 border-ink bg-ink px-2.5 py-0.5 font-mono text-xs font-black text-cream uppercase">
                  {active.code} · {active.badge}
                </span>
                <span className="rounded-lg border-2 border-ink bg-cream px-2.5 py-0.5 font-mono text-xs font-black text-ink">
                  {active.time} · {active.weather}
                </span>
              </div>

              <h2 className="mt-3 font-display text-3xl leading-none uppercase sm:text-5xl">
                {active.title}
              </h2>
              <p className="mt-1 font-mono text-xs font-black tracking-wider uppercase opacity-80">
                LOCATION: {active.building}
              </p>

              <p className="mt-3 text-sm leading-relaxed font-extrabold sm:text-base">{active.lore}</p>

              {/* Interactive Room Inspector UI (Zero Giant Painting!) */}
              <div className="mt-5 rounded-2xl border-[3px] border-ink bg-cream p-3.5 text-ink">
                <div className="font-mono text-[10px] font-black tracking-wider text-ink/60 uppercase">
                  ROOM INSPECTOR · TAP TO SCAN:
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {active.rooms.map((r, i) => (
                    <button
                      key={r.name}
                      type="button"
                      onClick={() => setRoomIdx(i)}
                      className={cx(
                        "cursor-pointer rounded-xl border-2 border-ink px-3 py-1 font-display text-xs transition",
                        i === roomIdx ? "bg-ink text-mustard" : "bg-white text-ink hover:bg-moon",
                      )}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-snug font-extrabold text-ink/85 sm:text-sm">
                  {activeRoom.note}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href={active.id === "halden" ? play.href : active.href}
                className="inline-flex min-h-[48px] items-center rounded-2xl border-[3px] border-ink bg-ink px-5 py-2.5 font-display text-sm text-cream shadow-[0_4px_0_#12152B] transition hover:-translate-y-0.5"
              >
                {active.cta} →
              </Link>
              <button
                type="button"
                onClick={() => setFilmCase(active)}
                className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-ink bg-cream px-4 py-2.5 font-display text-sm text-ink shadow-[0_4px_0_#1B1F3B] transition hover:-translate-y-0.5"
              >
                ▶ Watch Opening Film
              </button>
            </div>
          </div>

          {/* RIGHT MUGSHOT GRID (4 cols): Interactive Suspect Lineup */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-cream p-4 shadow-[0_6px_0_#12152B] lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-black tracking-wider text-ink uppercase">
                👤 SUSPECT LINEUP (4)
              </span>
              <span className="rounded-md border border-ink bg-moon px-2 py-0.5 font-mono text-[10px] font-black">
                TAP TO RATTLE!
              </span>
            </div>

            <div className="mt-3 grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {active.cast.map((person) => {
                const isShocked = Boolean(rattled[person.key]);
                const art = castArt[person.key]?.[isShocked ? "shocked" : "idle"];
                return (
                  <button
                    key={person.key}
                    type="button"
                    onClick={() => setRattled((r) => ({ ...r, [person.key]: !r[person.key] }))}
                    aria-pressed={isShocked}
                    className={cx(
                      "flex cursor-pointer items-center gap-3 rounded-2xl border-[3px] border-ink p-2.5 text-left transition hover:-translate-y-0.5",
                      isShocked
                        ? "bg-coral/20 shadow-[0_4px_0_#EF5B5B]"
                        : "bg-white shadow-[0_4px_0_#1B1F3B]",
                    )}
                  >
                    {art && (
                      <div
                        className="size-14 shrink-0 overflow-hidden rounded-xl border-2 border-ink"
                        style={{ backgroundColor: isShocked ? "#EF5B5B44" : `${active.accent}55` }}
                      >
                        <Image src={art} alt={person.name} sizes="56px" className="h-full w-full object-contain pt-0.5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-display text-base leading-none text-ink">
                          {person.name}
                        </span>
                        <span
                          className={cx(
                            "shrink-0 rounded border border-ink px-1.5 py-0.5 font-mono text-[9px] font-black uppercase",
                            isShocked ? "bg-coral text-cream" : "bg-cream text-ink/70",
                          )}
                        >
                          {isShocked ? "RATTLED!" : person.role}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-snug font-bold text-ink/75">{person.blurb}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* Per-Case Film Modal */}
      {filmCase && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${filmCase.title} opening film`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-4 backdrop-blur-sm"
          onClick={() => setFilmCase(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border-[4px] border-ink bg-black shadow-[0_10px_0_#F2B33D]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFilmCase(null)}
              aria-label="Close film"
              className="absolute top-3 right-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full border-[3px] border-ink bg-mustard text-xl font-black text-ink hover:bg-cream"
            >
              ×
            </button>
            <video
              src={filmCase.film}
              poster={filmCase.filmPoster}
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
