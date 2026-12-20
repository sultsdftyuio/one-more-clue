"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useState } from "react";
import case001Map from "@/assets/world/case-001/plate-map.webp";
import case002Map from "@/assets/world/case-002/plate-map.webp";
import case003Map from "@/assets/world/case-003/plate-map.webp";
import case004Map from "@/assets/world/case-004/plate-map.webp";
import { castArt } from "@/lib/cast-art";
import { cx } from "@/lib/cx";

type StopCast = { key: string; name: string; role: string; blurb: string };
type RoomPin = { id: string; label: string; x: string; y: string; note: string };

type Stop = {
  id: string;
  tab: string;
  time: string;
  caseCode: string;
  title: string;
  building: string;
  badge: string;
  accent: string;
  lore: string;
  image: StaticImageData;
  imageAlt: string;
  href: string;
  cta: string;
  pins: RoomPin[];
  cast: StopCast[];
};

const STOPS: Stop[] = [
  {
    id: "halden",
    tab: "01 · Halden · FREE",
    time: "12:40 AM",
    caseCode: "Case 001",
    title: "The Last Message",
    building: "Halden Innovation Building",
    badge: "Free to play",
    accent: "#F2B33D",
    lore: "Rain drums on the skylights while the HALO prototype vanishes before tomorrow's demo. A message blames its creator — except the clock in the corner disagrees.",
    image: case001Map,
    imageAlt: "Painted cutaway of Halden Innovation Building: two floors, seven rooms, and the rain-soaked North Gate",
    href: "/new/case-001",
    cta: "Enter Halden Building (Free)",
    pins: [
      { id: "lab4", label: "Lab 4", x: "26%", y: "33%", note: "Cabinet B sits open under humming strip lights. Somebody stayed late for tomorrow's demo." },
      { id: "security", label: "Security", x: "24%", y: "72%", note: "Six glowing screens, a half-cold slice of pizza, and a clipboard missing one quiet round." },
      { id: "lobby", label: "Lobby", x: "44%", y: "70%", note: "Warm bulbs bounce off the reception desk and the switchback stairs up to Lab 4." },
      { id: "gate", label: "North Gate", x: "84%", y: "64%", note: "The barrier arm sits quiet in the rain — but the number-plate camera never blinks." },
    ],
    cast: [
      { key: "c001-priya", name: "Priya Tran", role: "PhD researcher", blurb: "Built HALO. Hasn't slept properly in a month." },
      { key: "c001-squires", name: "Prof. Squires", role: "Lab director", blurb: "Needs tomorrow's investor demo to go perfectly." },
      { key: "c001-ozzy", name: "Ozzy Reyes", role: "Night security", blurb: "Knows every corridor, and every football score." },
      { key: "c001-rena", name: "Rena Voss", role: "Visiting engineer", blurb: "Here from Northgate Capital. Nobody met her before tonight." },
    ],
  },
  {
    id: "knht",
    tab: "02 · KNHT 99.1 FM",
    time: "12:15 AM",
    caseCode: "Case 002",
    title: "Dead Air",
    building: "KNHT 99.1 FM",
    badge: "Radio Station",
    accent: "#3FB8AF",
    lore: "Just after midnight, the city's favourite late-night show drops into nine minutes of silence. When the red light flickers back on, a £5,000 jackpot envelope is gone.",
    image: case002Map,
    imageAlt: "Painted cutaway of KNHT 99.1 FM radio station packed with broadcast gear, vinyl, green room, and car park",
    href: "/host?case=case-002",
    cta: "Visit KNHT 99.1 FM",
    pins: [
      { id: "studioA", label: "Studio A", x: "18%", y: "34%", note: "The red ON AIR box glows stubbornly over silent faders and a cold mug of coffee." },
      { id: "control", label: "Control Room", x: "37%", y: "34%", note: "Reel-to-reel safety tapes and blinking transmitter racks know every mute button press." },
      { id: "green", label: "Green Room", x: "18%", y: "72%", note: "Warm velvet sofa, a steaming kettle, and a glowing phone left face-up on the side table." },
      { id: "carpark", label: "Car Park", x: "86%", y: "66%", note: "One parked sedan beneath a humming sodium lamp — and a pole camera watching the lot." },
    ],
    cast: [
      { key: "c002-vince", name: "Vince Valentine", role: "Late-night host", blurb: "The voice of Night Owls. Loves an audience." },
      { key: "c002-tess", name: "Tess Okoye", role: "Producer", blurb: "Runs the show from the control room. Panics quietly." },
      { key: "c002-gus", name: "Gus Marley", role: "Night engineer", blurb: "Keeps the station on air. Takes a lot of smoke breaks." },
      { key: "c002-darla", name: "Darla Kingsley", role: "Midnight DJ", blurb: "Hosts the show after Vince. Wants his slot, and says so." },
    ],
  },
  {
    id: "maison",
    tab: "03 · Maison Lune",
    time: "9:45 PM",
    caseCode: "Case 003",
    title: "The Last Course",
    building: "Maison Lune",
    badge: "Parisian Bistro",
    accent: "#EF5B5B",
    lore: "Beneath brass heat lamps and candlelight, the most feared restaurant critic in the country collapses right after dessert. Upstairs, four people touched that plate.",
    image: case003Map,
    imageAlt: "Painted cutaway of Maison Lune bistro with pastry kitchen, copper pans, pass, storeroom, and dining rooms",
    href: "/host?case=case-003",
    cta: "Visit Maison Lune",
    pins: [
      { id: "pastry", label: "Pastry", x: "18%", y: "34%", note: "Still warm with vanilla, a glass cloche on marble, and copper pans overhead." },
      { id: "pass", label: "The Pass", x: "50%", y: "34%", note: "Three brass heat lamps hum over dangling tickets and an overhead kitchen camera." },
      { id: "table1", label: "Table 1", x: "23%", y: "72%", note: "A beeswax candle still flickers beside a critic's half-finished glass of Burgundy." },
      { id: "bar", label: "Cellar Bar", x: "86%", y: "72%", note: "Dusty bottles glow warmly behind the espresso machine and an open bar laptop." },
    ],
    cast: [
      { key: "c003-amelie", name: "Amélie Duret", role: "Head chef", blurb: "A perfectionist. Tonight's review could make or break her." },
      { key: "c003-bertrand", name: "Bertrand Carré", role: "Owner", blurb: "Tastes the chocolate course every single night." },
      { key: "c003-olu", name: "Olu Bello", role: "Sommelier", blurb: "Wine, charm, and a habit of tidying other people's work." },
      { key: "c003-ruth", name: "Ruth Vale", role: "Pastry chef", blurb: "Twelve years of desserts. Every chocolate course is hers." },
    ],
  },
  {
    id: "pinecrest",
    tab: "04 · Pinecrest",
    time: "12:20 AM",
    caseCode: "Case 004",
    title: "Snowed In",
    building: "Pinecrest Lodge",
    badge: "Alpine Lodge",
    accent: "#9B87F5",
    lore: "Snow stopped falling at 11:30, sealing the mountain in total silence. At midnight the lights die for two minutes — and a priceless diamond vanishes without leaving the lodge.",
    image: case004Map,
    imageAlt: "Painted cutaway of Pinecrest Lodge beside a calm moonlit snowy garden and scarfed snowman",
    href: "/host?case=case-004",
    cta: "Visit Pinecrest Lodge",
    pins: [
      { id: "lounge", label: "Lounge", x: "24%", y: "34%", note: "Crackling birch logs, red plaid curtains, and an empty glass display case." },
      { id: "boot", label: "Boot Room", x: "58%", y: "34%", note: "Winter parkas, skis, brass keycard tags, and damp boots drying by the stairs." },
      { id: "breaker", label: "Breaker Room", x: "46%", y: "72%", note: "Nine heavy fuse switches and faint wet boot prints leading toward the back door." },
      { id: "garden", label: "Snowman", x: "86%", y: "68%", note: "Not a flake falling now — just a calm garden snowman staring back at the lodge." },
    ],
    cast: [
      { key: "c004-otto", name: "Otto Brennan", role: "Lodge owner", blurb: "Your host. Very keen on comfort, and old fireplaces." },
      { key: "c004-lily", name: "Lily Ashford", role: "Guest & niece", blurb: "Nervous. Films everything on her phone." },
      { key: "c004-reginald", name: "Sir Reginald Pike", role: "Auctioneer", blurb: "Selling the diamond at ten. Holds a key to its case." },
      { key: "c004-greta", name: "Greta Holm", role: "Mountain guide", blurb: "Runs the ski trips. Has a master keycard." },
    ],
  },
];

export function MidnightMap({ play }: { play: { href: string; label: string } }) {
  const [stopId, setStopId] = useState<string>(STOPS[0].id);
  const [pinId, setPinId] = useState<string>(STOPS[0].pins[0].id);
  const [rattled, setRattled] = useState<Record<string, boolean>>({});

  const stop = STOPS.find((s) => s.id === stopId) ?? STOPS[0];
  const pin = stop.pins.find((p) => p.id === pinId) ?? stop.pins[0];

  const pickStop = (next: Stop) => {
    setStopId(next.id);
    setPinId(next.pins[0].id);
  };

  return (
    <section
      id="midnight-map"
      className="relative overflow-hidden bg-[#1A2145] px-4 py-16 sm:px-6 sm:py-22"
      style={{
        backgroundImage: "radial-gradient(rgba(255,246,226,0.08) 1.4px, transparent 1.4px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <div className="text-center">
          <p className="inline-block rotate-1 rounded-full border-[3px] border-ink bg-[#F2B33D] px-4 py-1 text-xs font-black tracking-[0.2em] text-ink uppercase shadow-[3px_3px_0_#1B1F3B]">
            Chapter II · 4 Buildings to Explore
          </p>
          <h2 className="mt-4 font-display text-4xl leading-none text-[#FFF6E2] uppercase sm:text-6xl [text-shadow:0_4px_0_#1B1F3B]">
            Pick Your Night. Step Inside.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base font-bold text-[#FFF6E2]/80 sm:text-lg">
            Every case drops you into its own richly painted cutaway building. Tap the room pins and rattle the suspects below.
          </p>
        </div>

        {/* 4 big colorful ticket tabs (instant switcher — zero endless scrolling!) */}
        <div role="tablist" aria-label="Choose a case building" className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STOPS.map((s) => {
            const on = s.id === stop.id;
            return (
              <button
                key={s.id}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => pickStop(s)}
                className={cx(
                  "rounded-2xl border-[3px] border-ink px-4 py-3 text-left font-display text-sm tracking-wide transition sm:text-base",
                  on
                    ? "-translate-y-1 text-ink shadow-[5px_5px_0_#1B1F3B]"
                    : "bg-[#252D5A] text-[#FFF6E2]/90 shadow-[3px_3px_0_#1B1F3B] hover:-translate-y-0.5 hover:bg-[#2F3970]",
                )}
                style={on ? { backgroundColor: s.accent } : undefined}
              >
                <span className={cx("block text-[0.65rem] font-black tracking-[0.14em] uppercase", on ? "text-ink/75" : "text-[#F2B33D]")}>
                  {s.time} · {s.badge}
                </span>
                <span className="mt-0.5 block truncate">{s.tab}</span>
              </button>
            );
          })}
        </div>

        {/* Active interactive building showcase panel */}
        <div
          key={stop.id}
          className="mt-6 rounded-[2rem] border-[4px] border-ink bg-[#FFF6E2] p-4 text-ink shadow-[10px_10px_0_#0E1126] sm:p-6"
        >
          {/* Header row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-black tracking-[0.16em] text-ink/70 uppercase">
                <span
                  className="rounded-md border-2 border-ink px-2 py-0.5 text-ink"
                  style={{ backgroundColor: stop.accent }}
                >
                  {stop.caseCode}
                </span>
                <span>{stop.title}</span>
              </p>
              <h3 className="mt-1.5 font-display text-3xl leading-none text-ink sm:text-4xl">
                {stop.building}
              </h3>
            </div>
            <Link
              href={stop.id === "halden" ? play.href : stop.href}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border-[3px] border-ink px-6 py-2 font-display text-base text-ink shadow-[4px_4px_0_#1B1F3B] transition hover:-translate-y-0.5"
              style={{ backgroundColor: stop.accent }}
            >
              {stop.cta} →
            </Link>
          </div>

          <p className="mt-2.5 max-w-3xl text-sm font-bold leading-relaxed text-ink/80 sm:text-base">
            {stop.lore}
          </p>

          {/* Painted cutaway building with 4 interactive room pins */}
          <div className="relative mt-4 overflow-hidden rounded-2xl border-[3px] border-ink bg-[#0D1020] shadow-[5px_5px_0_#1B1F3B]">
            <Image
              src={stop.image}
              alt={stop.imageAlt}
              sizes="(min-width: 1152px) 1100px, 100vw"
              className="h-auto w-full object-cover"
            />
            {stop.pins.map((p) => {
              const on = p.id === pin.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPinId(p.id)}
                  aria-pressed={on}
                  className={cx(
                    "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink px-2.5 py-1 text-[0.65rem] font-black shadow-[3px_3px_0_#1B1F3B] transition sm:px-3 sm:text-xs",
                    on ? "scale-110 text-ink" : "bg-[#FFF6E2] text-ink hover:scale-105",
                  )}
                  style={{ left: p.x, top: p.y, backgroundColor: on ? stop.accent : undefined }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Vibrant room lore ribbon */}
          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-ink px-4 py-3 text-ink shadow-[4px_4px_0_#1B1F3B]"
            style={{ backgroundColor: `${stop.accent}44` }}
          >
            <p className="text-sm font-extrabold sm:text-base">
              <span className="mr-1.5 rounded-md border-2 border-ink bg-[#FFF6E2] px-2 py-0.5 text-xs font-black uppercase">
                {pin.label}
              </span>
              {pin.note}
            </p>
          </div>

          {/* Interactive 4-suspect trading cards (tap to flip mood idle <-> shocked!) */}
          <div className="mt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-black tracking-[0.16em] text-ink/70 uppercase">
                Suspect Lineup
              </p>
              <p className="text-xs font-bold text-ink/60">
                Tap any suspect to rattle them!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stop.cast.map((person) => {
                const isShocked = Boolean(rattled[person.key]);
                const art = castArt[person.key]?.[isShocked ? "shocked" : "idle"];
                return (
                  <button
                    key={person.key}
                    type="button"
                    onClick={() => setRattled((r) => ({ ...r, [person.key]: !r[person.key] }))}
                    aria-pressed={isShocked}
                    className={cx(
                      "flex flex-col items-center rounded-2xl border-[3px] border-ink p-3 text-center transition hover:-translate-y-0.5 sm:flex-row sm:items-start sm:gap-3 sm:text-left",
                      isShocked
                        ? "bg-[#FFE0DA] shadow-[4px_4px_0_#EF5B5B]"
                        : "bg-white shadow-[4px_4px_0_#1B1F3B]",
                    )}
                  >
                    {art && (
                      <div
                        className="size-16 shrink-0 overflow-hidden rounded-xl border-2 border-ink"
                        style={{ backgroundColor: isShocked ? "#EF5B5B33" : `${stop.accent}44` }}
                      >
                        <Image src={art} alt={person.name} sizes="64px" className="h-full w-full object-contain pt-1" />
                      </div>
                    )}
                    <div className="mt-2 min-w-0 sm:mt-0">
                      <span
                        className={cx(
                          "inline-block rounded-md border border-ink px-1.5 py-0.2 text-[0.6rem] font-black tracking-wider uppercase",
                          isShocked ? "bg-[#EF5B5B] text-white" : "bg-[#FFF6E2] text-ink/70",
                        )}
                      >
                        {isShocked ? "Rattled!" : person.role}
                      </span>
                      <p className="mt-0.5 truncate font-display text-base leading-tight text-ink">{person.name}</p>
                      <p className="mt-0.5 text-xs leading-snug font-bold text-ink/75">{person.blurb}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
