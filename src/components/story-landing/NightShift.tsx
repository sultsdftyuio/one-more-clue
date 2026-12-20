"use client";

import Image from "next/image";
import { useState } from "react";
import samArt from "@/assets/art/detectives/sam.webp";
import meiArt from "@/assets/art/detectives/mei.webp";
import aliArt from "@/assets/art/detectives/ali.webp";
import joArt from "@/assets/art/detectives/jo.webp";
import { cx } from "@/lib/cx";

const DETECTIVES = [
  {
    id: "sam",
    name: "Sam",
    role: "Interviewer",
    bg: "#F2B33D",
    tilt: "-rotate-1",
    img: samArt,
    short: "Spots when someone pauses half a second too long.",
    secret:
      "Only Sam can pull a suspect aside inside the room, push a sore spot, and crack their alibi wide open with proof.",
    tool: "Questions & Alibis",
  },
  {
    id: "mei",
    name: "Mei",
    role: "Photographer",
    bg: "#EF5B5B",
    tilt: "rotate-1",
    img: meiArt,
    short: "Catches what everyone else walked straight past.",
    secret:
      "Only Mei can zoom deep into room photos, flash dark corners, and lay an old picture right over the live room.",
    tool: "Lens & Flash",
  },
  {
    id: "ali",
    name: "Ali",
    role: "Archivist",
    bg: "#9B87F5",
    tilt: "-rotate-1",
    img: aliArt,
    short: "Remembers every receipt, timetable, and minute.",
    secret:
      "Only Ali runs the Evidence Wall and the midnight rewind — pulling ghosts of the suspects back across the building.",
    tool: "Wall & Rewind",
  },
  {
    id: "jo",
    name: "Jo",
    role: "Tech",
    bg: "#3FB8AF",
    tilt: "rotate-1",
    img: joArt,
    short: "Listens to badge readers and machines that don't lie.",
    secret:
      "Only Jo can hack laptops, door logs, and CCTV feeds — cracking locked files once a teammate finds the password.",
    tool: "Logs & Cameras",
  },
] as const;

export function NightShift() {
  const [selected, setSelected] = useState<(typeof DETECTIVES)[number]["id"]>("sam");
  const current = DETECTIVES.find((d) => d.id === selected) ?? DETECTIVES[0];

  return (
    <section
      className="relative overflow-hidden bg-[#F8F1E1] px-4 py-16 text-ink sm:px-6 sm:py-22"
      style={{
        backgroundImage: "radial-gradient(rgba(27,31,59,0.12) 1.5px, transparent 1.5px)",
        backgroundSize: "22px 22px",
      }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <p className="inline-block -rotate-1 rounded-full border-[3px] border-ink bg-[#1B1F3B] px-4 py-1 text-xs font-black tracking-[0.2em] text-[#F2B33D] uppercase shadow-[3px_3px_0_#EF5B5B]">
            Chapter I · Meet the Night Shift
          </p>
          <h2 className="mt-4 font-display text-4xl leading-none text-ink uppercase sm:text-6xl">
            Four Phones. Four Superpowers.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base font-bold text-ink/75 sm:text-lg">
            Nobody gets the whole picture. What you dig up unlocks the very next clue on your friend&apos;s screen.
          </p>
        </div>

        {/* 4 bright color-blocked comic cards */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DETECTIVES.map((d) => {
            const on = d.id === selected;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelected(d.id)}
                aria-pressed={on}
                className={cx(
                  "group relative flex flex-col items-center rounded-3xl border-[4px] border-ink p-5 text-center transition duration-200",
                  d.tilt,
                  on
                    ? "-translate-y-2 rotate-0 shadow-[8px_8px_0_#1B1F3B]"
                    : "opacity-95 shadow-[4px_4px_0_#1B1F3B] hover:-translate-y-1 hover:rotate-0 hover:shadow-[7px_7px_0_#1B1F3B]",
                )}
                style={{ backgroundColor: d.bg }}
              >
                <span className="rounded-full border-2 border-ink bg-[#FFF6E2] px-3 py-0.5 text-[0.7rem] font-black tracking-[0.14em] text-ink uppercase">
                  {d.role}
                </span>
                <Image
                  src={d.img}
                  alt={d.name}
                  sizes="140px"
                  className="mt-2 h-auto w-28 drop-shadow-[0_6px_0_rgba(27,31,59,0.22)] transition group-hover:scale-105"
                />
                <h3 className="mt-1 font-display text-3xl text-ink">{d.name}</h3>
                <p className="mt-1 text-sm leading-snug font-extrabold text-ink/85">{d.short}</p>
              </button>
            );
          })}
        </div>

        {/* Crisp white/ink "Inside [Name]'s satchel" callout */}
        <div
          key={current.id}
          className="mx-auto mt-9 flex max-w-3xl flex-col items-center gap-4 rounded-3xl border-[4px] border-ink bg-white px-6 py-5 text-center shadow-[7px_7px_0_#1B1F3B] sm:flex-row sm:text-left"
        >
          <span
            className="shrink-0 rounded-2xl border-[3px] border-ink px-4 py-2 font-display text-sm tracking-wide text-ink uppercase shadow-[3px_3px_0_#1B1F3B]"
            style={{ backgroundColor: current.bg }}
          >
            {current.tool}
          </span>
          <div>
            <p className="text-xs font-black tracking-[0.16em] text-ink/60 uppercase">
              Inside {current.name}&apos;s Satchel
            </p>
            <p className="mt-1 text-base leading-relaxed font-extrabold text-ink sm:text-lg">
              {current.secret}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
