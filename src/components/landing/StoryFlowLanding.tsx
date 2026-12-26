"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import samArt from "@/assets/art/detectives/sam.webp";
import meiArt from "@/assets/art/detectives/mei.webp";
import aliArt from "@/assets/art/detectives/ali.webp";
import joArt from "@/assets/art/detectives/jo.webp";
import suspectIdle from "@/assets/art/suspect-circle-idle.webp";
import suspectShocked from "@/assets/art/suspect-circle-shocked.webp";
import magnifierArt from "@/assets/art/prop-magnifier.webp";
import keycardArt from "@/assets/art/prop-keycard.webp";
import pushpinArt from "@/assets/art/prop-pushpin.webp";
import { cx } from "@/lib/cx";

const TIMELINE = [
  { time: "8:30 PM", room: "Loading Bay", x: "14%", y: "66%", alert: false, line: "Ollie drops off lab crates. Logged in cleanly." },
  { time: "8:50 PM", room: "Lobby Desk", x: "44%", y: "68%", alert: false, line: "Signs out at reception & claims he drove straight home." },
  { time: "9:17 PM", room: "North Gate (!)", x: "82%", y: "64%", alert: true, line: "CAUGHT: Van #12 swipes right back through North Gate!" },
  { time: "12:40 AM", room: "Lab 4", x: "26%", y: "30%", alert: true, line: "HALO prototype gone. Your 4-phone squad arrives." },
] as const;

const HERO_ROOMS = [
  { id: "lab4", name: "Lab 4", tag: "MEI", color: "#EF5B5B" },
  { id: "sec", name: "Security", tag: "JO", color: "#3FB8AF" },
  { id: "lob", name: "Lobby", tag: "SAM", color: "#9B87F5" },
  { id: "gate", name: "North Gate", tag: "ALI", color: "#F2B33D" },
] as const;

export function StoryFlowLanding({ play }: { play: { href: string; label: string } }) {
  const [filmOpen, setFilmOpen] = useState(false);
  const [joined, setJoined] = useState(false);
  const [voted, setVoted] = useState(false);
  const [heroRattled, setHeroRattled] = useState(false);
  const [heroRoom, setHeroRoom] = useState("sec");
  const [secs, setSecs] = useState(29);

  // Connected clue-flow state across all 4 phones
  const [clueVan, setClueVan] = useState(false);
  const [clueGate, setClueGate] = useState(false);
  const [cluePhoto, setCluePhoto] = useState(false);
  const [pin, setPin] = useState("");
  const [zoom, setZoom] = useState(1.2);
  const [uvMode, setUvMode] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [timeIdx, setTimeIdx] = useState(1);
  const [objected, setObjected] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setSecs((s) => (s + 1) % 60), 1000);
    return () => clearInterval(id);
  }, []);

  const clueCount = Number(clueVan) + Number(clueGate) + Number(cluePhoto);
  const stop = TIMELINE[timeIdx] ?? TIMELINE[0];

  const pressKey = (k: string) => {
    if (k === "C") {
      setPin("");
      return;
    }
    const next = (pin + k).slice(0, 2);
    setPin(next);
    if (next === "12") setClueGate(true);
  };

  const snapPhoto = () => {
    setFlashing(true);
    setCluePhoto(true);
    setTimeout(() => setFlashing(false), 400);
  };

  return (
    <div className="relative overflow-hidden bg-night text-cream">
      {/* ==================== ACT 1: OVERFLOWING EDGE-TO-EDGE LAYERED UI HERO ==================== */}
      <section
        className="relative isolate min-h-[100svh] overflow-hidden px-3 pt-20 pb-20 sm:px-5 sm:pt-22 sm:pb-24"
        style={{
          background:
            "radial-gradient(circle at 12% 18%, #F2B33D40 0%, transparent 38%), radial-gradient(circle at 88% 20%, #3FB8AF48 0%, transparent 40%), radial-gradient(circle at 50% 85%, #EF5B5B40 0%, transparent 45%), radial-gradient(circle at 80% 75%, #9B87F545 0%, transparent 42%), #1B1F3B",
        }}
      >
        {/* Criss-crossing detective red & gold SVG strings weaving behind all floating UI */}
        <svg
          aria-hidden
          viewBox="0 0 1440 820"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
        >
          <path d="M -30 140 C 300 40, 520 320, 860 180 C 1100 80, 1280 280, 1480 200" fill="none" stroke="#F2B33D" strokeWidth="4" strokeDasharray="10 10" />
          <path d="M -20 580 C 260 420, 540 680, 880 480 C 1120 340, 1280 620, 1480 510" fill="none" stroke="#EF5B5B" strokeWidth="4" strokeDasharray="10 9" />
          <path d="M 180 -20 C 340 240, 680 340, 740 840" fill="none" stroke="#3FB8AF" strokeWidth="3.5" strokeDasharray="8 10" opacity="0.7" />
          <path d="M 1220 -20 C 1020 260, 880 460, 1140 840" fill="none" stroke="#9B87F5" strokeWidth="3.5" strokeDasharray="8 10" opacity="0.7" />
        </svg>

        {/* FULL-WIDTH OVERFLOWING 3-COLUMN LAYERED COLLAGE (Fills 85%+ of viewport with living UI!) */}
        <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-4 lg:grid-cols-12">

          {/* ---- LEFT OVERFLOWING UI STREAM (3 cols) ---- */}
          <div className="hidden flex-col gap-3.5 lg:col-span-3 lg:flex">
            {/* 1. Evidence Tag + Magnifier (Mustard, tilted) */}
            <div className="relative rounded-[1.6rem] border-[3px] border-ink bg-mustard p-3.5 text-ink shadow-[0_6px_0_#12152B] -rotate-3 transition hover:z-30 hover:rotate-0">
              <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase">
                <span className="rounded bg-ink px-1.5 py-0.5 text-mustard">EXHIBIT #042</span>
                <span>12:40:{String(secs).padStart(2, "0")}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2.5">
                <Image src={magnifierArt} alt="" sizes="44px" className="w-11 shrink-0 -rotate-12" />
                <div>
                  <div className="font-display text-base leading-tight">HALO PROTOTYPE</div>
                  <div className="text-xs font-extrabold text-ink/75">Missing from Lab 4 · Cabinet B</div>
                </div>
              </div>
            </div>

            {/* 2. Live Group Chat Thread (Cream + Lilac + Teal stacked bubbles!) */}
            <div className="space-y-2 pl-2">
              <div className="rounded-3xl rounded-bl-sm border-[3px] border-ink bg-lilac px-3.5 py-2.5 text-ink shadow-[0_5px_0_#12152B] rotate-2">
                <div className="font-mono text-[9px] font-black uppercase">SAM · INTERVIEWER</div>
                <p className="text-xs font-extrabold leading-snug">&ldquo;He swears he left at 8:50 PM!&rdquo;</p>
              </div>
              <div className="ml-4 rounded-3xl rounded-br-sm border-[3px] border-ink bg-teal px-3.5 py-2.5 text-ink shadow-[0_5px_0_#12152B] -rotate-2">
                <div className="font-mono text-[9px] font-black uppercase">JO · TECH</div>
                <p className="text-xs font-extrabold leading-snug">&ldquo;Nope — Key #12 swiped at 9:17!&rdquo;</p>
              </div>
              <div className="rounded-3xl rounded-bl-sm border-[3px] border-ink bg-coral px-3.5 py-2.5 text-cream shadow-[0_5px_0_#12152B] rotate-1">
                <div className="font-mono text-[9px] font-black uppercase">MEI · PHOTO</div>
                <p className="text-xs font-extrabold leading-snug">&ldquo;Fresh tire tracks by North Gate!&rdquo;</p>
              </div>
            </div>

            {/* 3. Live Majority Vote Pill (Interactive!) */}
            <button
              type="button"
              onClick={() => setVoted((v) => !v)}
              className="cursor-pointer rounded-[1.6rem] border-[3px] border-ink bg-cream p-3.5 text-left text-ink shadow-[0_6px_0_#12152B] -rotate-2 transition hover:-translate-y-0.5 hover:rotate-0"
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase">
                <span className="text-coral-dk">● TEAM PROOF VOTE</span>
                <span>{voted ? "4 / 4 READY!" : "3 / 4 VOTED"}</span>
              </div>
              <div className="mt-2 h-3.5 w-full overflow-hidden rounded-full border-2 border-ink bg-ink p-0.5">
                <div
                  className="h-full rounded-full bg-mustard transition-all duration-300"
                  style={{ width: voted ? "100%" : "75%" }}
                />
              </div>
              <div className="mt-1.5 font-display text-xs text-ink">
                {voted ? "✓ OBJECTION TRIGGERED!" : "+ Tap to cast 4th vote"}
              </div>
            </button>

            {/* 4. Floating Keycard Badge Swipe */}
            <div className="flex items-center gap-2.5 rounded-full border-[3px] border-ink bg-moon px-4 py-2 text-ink shadow-[0_5px_0_#12152B] rotate-2">
              <Image src={keycardArt} alt="" sizes="32px" className="w-8 shrink-0" />
              <div className="font-mono text-[11px] font-black">KEY #12 · ACCESS GRANTED</div>
            </div>
          </div>

          {/* ---- CENTER FOCAL HERO STAGE (6 cols · Overlapping Layered Sticker Stack!) ---- */}
          <div className="relative z-20 flex flex-col items-center text-center lg:col-span-6">
            {/* Floating Live Voice Bar right above headline */}
            <div className="mb-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-[3px] border-ink bg-cream px-4 py-1.5 text-ink shadow-[0_5px_0_#12152B] -rotate-1">
              <span className="size-2.5 animate-pulse rounded-full bg-coral" />
              <span className="font-mono text-xs font-black uppercase">LIVE CO-OP · 2–4 PHONES</span>
              <span className="rounded-full bg-teal px-2 py-0.5 font-mono text-[10px] font-black">VOICE BUILT-IN</span>
              <span className="rounded-full bg-mustard px-2 py-0.5 font-mono text-[10px] font-black">FREE CASE</span>
            </div>

            {/* Layered Colorful Hero Frame (Not a plain void!) */}
            <div className="relative w-full rounded-[2.6rem] border-[4px] border-ink bg-cream p-6 text-ink shadow-[0_12px_0_#12152B] sm:p-8">
              {/* Corner floating pushpin & badge */}
              <Image src={pushpinArt} alt="" sizes="36px" className="pointer-events-none absolute -top-4 -left-3 w-9 -rotate-12" />
              <span className="absolute -top-4 right-5 rotate-3 rounded-full border-[3px] border-ink bg-coral px-3.5 py-1 font-display text-xs text-cream shadow-[0_3px_0_#1B1F3B]">
                NO APP · NO SIGN-UP
              </span>

              <h1 className="font-display text-[clamp(2.7rem,5.8vw,4.7rem)] leading-[0.9] tracking-tight text-ink uppercase">
                Pass Clues.
                <span className="mt-1 inline-block rounded-2xl border-[3px] border-ink bg-mustard px-3 py-0.5 text-ink -rotate-1">
                  Break Alibis.
                </span>
                <span className="mt-1 block text-coral">Catch the Liar.</span>
              </h1>

              <p className="mx-auto mt-4 max-w-lg text-base leading-snug font-extrabold text-ink/80 sm:text-lg">
                One invite link turns 2–4 friends&apos; phones into a live mystery squad. Every screen holds a different tool — nobody solves it alone.
              </p>

              {/* 4 Overlapping Detective Role Pucks inside the hero stage */}
              <div className="mt-5 flex flex-wrap items-end justify-center gap-2.5">
                {[
                  { name: "Sam", role: "Interviewer", img: samArt, bg: "#9B87F5", rot: "-rotate-3" },
                  { name: "Jo", role: "Tech", img: joArt, bg: "#3FB8AF", rot: "rotate-2" },
                  { name: "Mei", role: "Photo", img: meiArt, bg: "#EF5B5B", rot: "-rotate-2" },
                  { name: "Ali", role: "Archivist", img: aliArt, bg: "#F2B33D", rot: "rotate-3" },
                ].map((d) => (
                  <div
                    key={d.name}
                    className={cx(
                      "flex items-center gap-2 rounded-2xl border-[3px] border-ink px-3 py-1.5 text-left text-ink shadow-[0_4px_0_#1B1F3B] transition hover:-translate-y-1",
                      d.rot,
                    )}
                    style={{ backgroundColor: d.bg }}
                  >
                    <Image src={d.img} alt={d.name} sizes="40px" className="size-10 object-contain" />
                    <div>
                      <div className="font-display text-sm leading-none">{d.name}</div>
                      <div className="font-mono text-[9px] font-black uppercase opacity-80">{d.role}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Primary CTAs */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={play.href}
                  className="inline-flex min-h-[56px] items-center gap-2 rounded-full border-[3px] border-ink bg-coral px-7 py-3 font-display text-lg text-cream shadow-[0_6px_0_#1B1F3B,inset_0_-4px_0_#C94545] transition hover:-translate-y-1"
                >
                  {play.label} →
                </Link>
                <button
                  type="button"
                  onClick={() => setFilmOpen(true)}
                  className="inline-flex min-h-[56px] cursor-pointer items-center gap-2.5 rounded-full border-[3px] border-ink bg-mustard px-6 py-3 font-display text-base text-ink shadow-[0_6px_0_#1B1F3B,inset_0_-4px_0_#D3922A] transition hover:-translate-y-1"
                >
                  <span className="grid size-7 place-items-center rounded-full border-2 border-ink bg-cream pl-0.5 text-xs">
                    ▶
                  </span>
                  Watch 25s Film
                </button>
              </div>
            </div>

            {/* Flowing Interactive Room-Radar Strip tucked right beneath the center card */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-full border-[3px] border-ink bg-dusk px-4 py-2 text-cream shadow-[0_6px_0_#12152B] rotate-1">
              <span className="font-mono text-[10px] font-black text-mustard uppercase">LIVE RADAR:</span>
              {HERO_ROOMS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setHeroRoom(r.id)}
                  className={cx(
                    "cursor-pointer rounded-full border-2 border-ink px-2.5 py-0.5 font-mono text-[10px] font-black transition",
                    heroRoom === r.id ? "scale-105 text-ink" : "bg-night text-cream/80 hover:bg-ink",
                  )}
                  style={heroRoom === r.id ? { backgroundColor: r.color } : undefined}
                >
                  {r.name} · {r.tag}
                </button>
              ))}
            </div>
          </div>

          {/* ---- RIGHT OVERFLOWING UI STREAM (3 cols) ---- */}
          <div className="hidden flex-col gap-3.5 lg:col-span-3 lg:flex">
            {/* 1. Live CCTV CRT Window (Teal + Night, tilted) */}
            <div className="rounded-[1.6rem] border-[3px] border-ink bg-teal p-3 text-ink shadow-[0_6px_0_#12152B] rotate-3 transition hover:z-30 hover:rotate-0">
              <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase">
                <span>CAM 04 · NORTH GATE</span>
                <span className="rounded bg-coral px-1.5 py-0.5 text-cream">● REC</span>
              </div>
              <div className="mt-2 rounded-xl border-2 border-ink bg-night p-2.5 font-mono text-[11px] text-teal">
                <div className="text-mustard font-black">21:17:04 · PLATE HIT</div>
                <div className="text-cream">VAN #12 ENTERED BARRIER</div>
              </div>
            </div>

            {/* 2. Interactive Suspect Mugshot Polaroid (Tap to Rattle!) */}
            <button
              type="button"
              onClick={() => setHeroRattled((r) => !r)}
              className={cx(
                "cursor-pointer rounded-[1.6rem] border-[3px] border-ink p-3.5 text-left text-ink shadow-[0_6px_0_#12152B] -rotate-2 transition hover:-translate-y-0.5 hover:rotate-0",
                heroRattled ? "bg-coral text-cream" : "bg-cream",
              )}
            >
              <div className="flex items-center gap-3">
                <div className="size-14 shrink-0 overflow-hidden rounded-2xl border-2 border-ink bg-moon">
                  <Image
                    src={heroRattled ? suspectShocked : suspectIdle}
                    alt="Ollie"
                    sizes="56px"
                    className="h-full w-full object-contain pt-1"
                  />
                </div>
                <div>
                  <span className="rounded bg-ink px-1.5 py-0.5 font-mono text-[9px] font-black text-mustard uppercase">
                    {heroRattled ? "ALIBI CRACKED!" : "SUSPECT #01"}
                  </span>
                  <div className="mt-0.5 font-display text-base leading-none">
                    {heroRattled ? "Rattled!" : "Tap to press Ollie"}
                  </div>
                  <div className="mt-0.5 text-[11px] font-extrabold opacity-80">
                    {heroRattled ? "\"Okay, I drive Van #12!\"" : "\"I went straight home!\""}
                  </div>
                </div>
              </div>
            </button>

            {/* 3. Interactive Room Code Invite Ticket (Mustard) */}
            <button
              type="button"
              onClick={() => setJoined((j) => !j)}
              className={cx(
                "cursor-pointer rounded-[1.6rem] border-[3px] border-ink p-3.5 text-left text-ink shadow-[0_6px_0_#12152B] rotate-2 transition hover:-translate-y-0.5 hover:rotate-0",
                joined ? "bg-teal" : "bg-mustard",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-black uppercase">ROOM CODE</span>
                <div className="flex gap-1">
                  {["H", "A", "L", "D"].map((ch) => (
                    <span key={ch} className="grid size-6 place-items-center rounded-md border-2 border-ink bg-cream font-display text-xs">
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-2 font-display text-sm">
                {joined ? "✓ YOU'RE IN SEAT 4 (READY!)" : "+ TAP TO GRAB SEAT 4"}
              </div>
            </button>

            {/* 4. Floating Objection Stamp + Stars Clipping */}
            <div className="flex items-center justify-between gap-2 rounded-full border-[3px] border-ink bg-lilac px-4 py-2 text-ink shadow-[0_5px_0_#12152B] -rotate-3">
              <span className="font-display text-sm">OBJECTION! 🔥</span>
              <span className="rounded-full bg-cream px-2 py-0.5 font-mono text-[10px] font-black">★★★ 3/3</span>
            </div>
          </div>

        </div>

        {/* Flowing Wave into Cream Story Trail */}
        <svg
          aria-hidden
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-12 w-full sm:h-16"
        >
          <path d="M0,40 C360,90 1080,-10 1440,50 L1440,80 L0,80 Z" fill="#FFF4E0" />
        </svg>
      </section>

      {/* ==================== ACT 2: FULL-WIDTH WINDING CLUE FLOW (BOTH SIDES PACKED WITH LIVING UI!) ==================== */}
      <section className="relative bg-cream px-4 pt-8 pb-24 text-ink sm:px-6 sm:pb-28">
        {/* Continuous Winding Red-String SVG connecting all 4 beats */}
        <svg
          aria-hidden
          viewBox="0 0 1200 1320"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-20 mx-auto hidden h-[88%] w-full max-w-6xl lg:block"
        >
          <path
            d="M 320 120 C 720 130, 880 260, 840 390 C 800 520, 260 510, 310 680 C 360 850, 880 820, 830 1000 C 780 1140, 600 1190, 600 1290"
            fill="none"
            stroke="#EF5B5B"
            strokeWidth="6"
            strokeDasharray="14 12"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-6xl space-y-12">
          {/* Header Pill + Live Clue Chain Tracker */}
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-[3px] border-ink bg-mustard px-4 py-1.5 font-mono text-xs font-black uppercase shadow-[0_4px_0_#1B1F3B] -rotate-1">
              <span>PLAYABLE CLUE FLOW ({clueCount}/3)</span>
              <span className={cx("rounded-full border border-ink px-2 py-0.5", clueVan ? "bg-lilac" : "bg-cream/70")}>
                {clueVan ? "✓ VAN #12" : "1. VAN"}
              </span>
              <span>→</span>
              <span className={cx("rounded-full border border-ink px-2 py-0.5", clueGate ? "bg-teal" : "bg-cream/70")}>
                {clueGate ? "✓ 9:17 CAM" : "2. GATE"}
              </span>
              <span>→</span>
              <span className={cx("rounded-full border border-ink px-2 py-0.5", cluePhoto ? "bg-coral text-cream" : "bg-cream/70")}>
                {cluePhoto ? "✓ TRACKS" : "3. PHOTO"}
              </span>
            </div>
            <h2 className="mt-4 font-display text-4xl leading-[0.94] text-ink uppercase sm:text-6xl">
              Follow One Clue Across All 4 Phones
            </h2>
          </div>

          {/* ---- BEAT 1: SAM (LEFT) + COMPANION VOICE/STRESS/STICKY ARTIFACTS (RIGHT) ---- */}
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* Main Interactive Instrument (7 cols) */}
            <div className="lg:col-span-7">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-lilac px-3.5 py-1 font-mono text-xs font-black shadow-[0_3px_0_#1B1F3B] -rotate-2">
                12:08 AM · PHONE 1: SAM (INTERVIEWER)
              </div>
              <div className="flex flex-col items-center gap-4 rounded-[2.2rem] border-[4px] border-ink bg-lilac p-5 shadow-[0_8px_0_#1B1F3B] -rotate-1 sm:flex-row">
                <div className="relative shrink-0">
                  <div className={cx("size-24 overflow-hidden rounded-full border-[4px] border-ink", clueVan ? "bg-coral/35" : "bg-moon")}>
                    <Image src={clueVan ? suspectShocked : suspectIdle} alt="Ollie" sizes="96px" className="h-full w-full object-contain pt-1.5" />
                  </div>
                  <span className={cx("absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-ink px-2.5 py-0.5 font-mono text-[10px] font-black uppercase", clueVan ? "bg-coral text-cream" : "bg-cream text-ink")}>
                    {clueVan ? "RATTLED!" : "OLLIE"}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="font-mono text-[10px] font-black uppercase text-ink/75">TAP THE SUSPICIOUS WORD:</div>
                  <p className="mt-1.5 text-lg leading-relaxed font-extrabold text-ink sm:text-xl">
                    &ldquo;I dropped the crate at 8:50, parked{" "}
                    <button
                      type="button"
                      onClick={() => setClueVan(true)}
                      className={cx(
                        "cursor-pointer rounded-xl border-[3px] border-ink px-2.5 py-0.5 font-black transition",
                        clueVan ? "bg-coral text-cream shadow-[0_3px_0_#1B1F3B]" : "bg-mustard text-ink shadow-[0_3px_0_#1B1F3B] hover:-translate-y-0.5",
                      )}
                    >
                      van #12
                    </button>
                    , and went straight home!&rdquo;
                  </p>
                  <div className="mt-2 font-mono text-xs font-black text-ink/80">
                    {clueVan ? "✓ CLUE SENT TO JO'S PHONE: VAN #12 ↘" : "👆 Tap 'van #12' to catch Ollie's slip"}
                  </div>
                </div>
              </div>
            </div>

            {/* Companion Flowing UI Artifacts (5 cols — fills the right side!) */}
            <div className="flex flex-wrap items-center justify-center gap-3 lg:col-span-5 lg:justify-start">
              <div className="w-48 rounded-3xl border-[3px] border-ink bg-night p-3.5 text-cream shadow-[0_5px_0_#1B1F3B] rotate-3">
                <div className="flex justify-between font-mono text-[10px] font-black text-moon">
                  <span>HEARTBEAT</span>
                  <span className={clueVan ? "text-coral" : "text-teal"}>{clueVan ? "142 BPM!" : "74 BPM"}</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-dusk">
                  <div className="h-full transition-all duration-300" style={{ width: clueVan ? "94%" : "28%", backgroundColor: clueVan ? "#EF5B5B" : "#3FB8AF" }} />
                </div>
              </div>
              <div className="rounded-3xl border-[3px] border-ink bg-moon p-3.5 text-ink shadow-[0_5px_0_#1B1F3B] -rotate-3">
                <div className="font-mono text-[9px] font-black text-coral-dk uppercase">STICKY NOTE</div>
                <div className="font-display text-sm">&ldquo;Only Sam can push sore spots!&rdquo;</div>
              </div>
              <div className="flex items-center gap-2 rounded-full border-[3px] border-ink bg-mustard px-4 py-2 font-mono text-xs font-black shadow-[0_4px_0_#1B1F3B] rotate-2">
                <span>PASSES CODE</span>
                <span className="rounded bg-ink px-2 py-0.5 text-mustard">12 → JO</span>
              </div>
            </div>
          </div>

          {/* ---- BEAT 2: COMPANION LOG TAPE (LEFT) + JO'S KEYPAD TERMINAL (RIGHT) ---- */}
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* Companion Flowing UI Artifacts (5 cols — fills the left side!) */}
            <div className="order-2 flex flex-wrap items-center justify-center gap-3 lg:order-1 lg:col-span-5 lg:justify-end">
              <div className="w-56 rounded-3xl border-[3px] border-ink bg-white p-3.5 text-ink shadow-[0_5px_0_#1B1F3B] -rotate-2">
                <div className="font-mono text-[10px] font-black text-teal-dk uppercase">DOOR_SWIPE_PRINTOUT</div>
                <div className="mt-1.5 space-y-1 font-mono text-[11px] font-bold">
                  <div className="text-ink/55">20:50 · OLLIE [EXIT]</div>
                  <div className={cx("rounded px-1.5 py-0.5", clueGate ? "bg-coral text-cream" : "bg-moon text-ink")}>
                    {clueGate ? "21:17 · VAN #12 [ENTRY !!]" : "21:17 · [ENCRYPTED]"}
                  </div>
                </div>
              </div>
              <div className="rounded-full border-[3px] border-ink bg-dusk px-4 py-2 font-mono text-xs font-black text-teal shadow-[0_4px_0_#1B1F3B] rotate-3">
                ● 4 LIVE CCTV FEEDS
              </div>
            </div>

            {/* Main Interactive Instrument (7 cols) */}
            <div className="order-1 lg:order-2 lg:col-span-7">
              <div className="mb-2 flex justify-end">
                <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-teal px-3.5 py-1 font-mono text-xs font-black shadow-[0_3px_0_#1B1F3B] rotate-2">
                  12:12 AM · PHONE 2: JO (TECH)
                </span>
              </div>
              <div className="flex flex-col gap-4 rounded-[2.2rem] border-[4px] border-ink bg-teal p-5 shadow-[0_8px_0_#1B1F3B] rotate-1 sm:flex-row sm:items-center">
                <div className="flex-1 rounded-2xl border-[3px] border-ink bg-night p-4 font-mono text-xs text-teal">
                  <div className="flex items-center justify-between text-[10px] font-black">
                    <span>NORTH_GATE_CAM</span>
                    <span className={clueGate ? "text-teal" : "text-coral"}>{clueGate ? "● UNLOCKED" : "🔒 LOCKED"}</span>
                  </div>
                  {clueGate ? (
                    <div className="mt-3 rounded-xl bg-teal/20 p-2.5 text-cream">
                      <div className="font-black text-mustard">ALERT · 9:17 PM</div>
                      <div className="mt-0.5 font-bold">VAN #12 SWIPED BACK IN!</div>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <div className="text-cream/80">ENTER VAN CODE FROM SAM:</div>
                      <div className="mt-1 text-2xl font-black tracking-[0.35em] text-mustard">
                        {(pin + "__").slice(0, 2).split("").join(" ")}
                      </div>
                    </div>
                  )}
                </div>
                <div className="grid w-full grid-cols-3 gap-1.5 rounded-2xl border-[3px] border-ink bg-ink p-2.5 sm:w-44">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "12"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => pressKey(k)}
                      className={cx(
                        "cursor-pointer rounded-xl border-2 border-ink py-1.5 font-display text-xs transition active:translate-y-0.5",
                        k === "C" ? "bg-coral text-cream" : k === "12" ? "bg-mustard text-ink" : "bg-cream text-ink hover:bg-moon",
                      )}
                    >
                      {k === "12" ? "TRY 12" : k}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ---- BEAT 3: MEI'S CAMERA (LEFT) + FANNED POLAROID STACK & UV SWITCH (RIGHT) ---- */}
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* Main Interactive Instrument (7 cols) */}
            <div className="lg:col-span-7">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-coral px-3.5 py-1 font-mono text-xs font-black text-cream shadow-[0_3px_0_#1B1F3B] -rotate-2">
                12:19 AM · PHONE 3: MEI (PHOTOGRAPHER)
              </div>
              <div className="flex flex-col gap-4 rounded-[2.2rem] border-[4px] border-ink bg-coral p-5 text-cream shadow-[0_8px_0_#1B1F3B] -rotate-1 sm:flex-row sm:items-center">
                <div
                  className={cx(
                    "relative flex h-36 flex-1 flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-ink p-3.5 transition-colors",
                    uvMode ? "bg-[#2A1659]" : "bg-night",
                  )}
                >
                  <div className="flex justify-between font-mono text-[10px] font-black text-mustard">
                    <span>LENS {zoom.toFixed(1)}×</span>
                    <span className="text-teal">{uvMode ? "UV LIGHT ON" : "● NORTH GATE"}</span>
                  </div>
                  <div
                    className="mx-auto my-auto rounded-xl border-2 border-dashed border-mustard px-3 py-1.5 text-center transition-transform"
                    style={{ transform: `scale(${Math.min(zoom, 1.35)})` }}
                  >
                    <div className="font-display text-sm text-moon">
                      {cluePhoto || zoom >= 1.8 ? "FRESH TIRE TRACKS!" : "Zoom or Flash →"}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.4}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    aria-label="Camera zoom"
                    className="w-full accent-mustard"
                  />
                  {flashing && <div className="pointer-events-none absolute inset-0 bg-white/90" />}
                </div>
                <div className="flex flex-col gap-2 sm:w-40">
                  <button
                    type="button"
                    onClick={snapPhoto}
                    className="w-full cursor-pointer rounded-full border-[3px] border-ink bg-mustard py-2.5 font-display text-sm text-ink shadow-[0_4px_0_#1B1F3B] transition hover:-translate-y-0.5"
                  >
                    ⚡ SNAP FLASH
                  </button>
                  <button
                    type="button"
                    onClick={() => setUvMode((u) => !u)}
                    className="w-full cursor-pointer rounded-full border-[3px] border-ink bg-lilac py-2 font-mono text-xs font-black text-ink shadow-[0_3px_0_#1B1F3B]"
                  >
                    {uvMode ? "UV: ON ✓" : "TOGGLE UV"}
                  </button>
                </div>
              </div>
            </div>

            {/* Companion Polaroid Prints (5 cols) */}
            <div className="flex flex-wrap items-center justify-center gap-3 lg:col-span-5 lg:justify-start">
              <div className={cx("w-44 rounded-2xl border-[3px] border-ink bg-white p-3 text-center text-ink shadow-[0_6px_0_#1B1F3B] rotate-3 transition", cluePhoto ? "opacity-100" : "opacity-75")}>
                <div className="rounded-xl border-2 border-ink bg-dusk py-4 font-display text-xs text-moon">
                  {cluePhoto ? "📸 TIRE TREAD #12" : "BLANK PRINT"}
                </div>
                <div className="mt-1.5 font-mono text-[10px] font-black text-coral-dk">
                  {cluePhoto ? "DEVELOPED ✓" : "TAP SNAP FLASH"}
                </div>
              </div>
              <div className="rounded-3xl border-[3px] border-ink bg-teal p-3 text-ink shadow-[0_5px_0_#1B1F3B] -rotate-3">
                <div className="font-mono text-[10px] font-black uppercase">PHOTO OVERLAY</div>
                <div className="font-display text-sm">Compare 8:50 vs 9:17!</div>
              </div>
            </div>
          </div>

          {/* ---- BEAT 4: MINI RADAR (LEFT) + ALI'S REWIND TIMELINE (RIGHT) ---- */}
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* Companion Mini Radar where Ollie's Ghost Pin Moves as you Scrub! (5 cols) */}
            <div className="order-2 lg:order-1 lg:col-span-5">
              <div className="relative h-40 overflow-hidden rounded-[2rem] border-[4px] border-ink bg-dusk p-3 text-cream shadow-[0_7px_0_#1B1F3B] -rotate-2">
                <div className="flex justify-between font-mono text-[10px] font-black text-mustard">
                  <span>MIDNIGHT REWIND MAP</span>
                  <span>{stop.time}</span>
                </div>
                <div className="mt-2 grid h-24 grid-cols-2 gap-1.5 opacity-60">
                  <div className="rounded-lg border border-cream/30 p-1 font-mono text-[9px]">LAB 4</div>
                  <div className="rounded-lg border border-cream/30 p-1 font-mono text-[9px]">NORTH GATE</div>
                  <div className="rounded-lg border border-cream/30 p-1 font-mono text-[9px]">LOADING BAY</div>
                  <div className="rounded-lg border border-cream/30 p-1 font-mono text-[9px]">LOBBY</div>
                </div>
                {/* Animated Ghost Pin */}
                <div
                  className={cx(
                    "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink px-2.5 py-1 font-mono text-[10px] font-black shadow-[0_3px_0_#12152B] transition-all duration-300",
                    stop.alert ? "bg-coral text-cream" : "bg-mustard text-ink",
                  )}
                  style={{ left: stop.x, top: stop.y }}
                >
                  👻 OLLIE
                </div>
              </div>
            </div>

            {/* Main Interactive Instrument (7 cols) */}
            <div className="order-1 lg:order-2 lg:col-span-7">
              <div className="mb-2 flex justify-end">
                <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-mustard px-3.5 py-1 font-mono text-xs font-black shadow-[0_3px_0_#1B1F3B] rotate-2">
                  12:26 AM · PHONE 4: ALI (ARCHIVIST REWIND)
                </span>
              </div>
              <div className="rounded-[2.2rem] border-[4px] border-ink bg-mustard p-5 text-ink shadow-[0_8px_0_#1B1F3B] rotate-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-xl">Scrub the Night to Expose the Lie</span>
                  <span className="rounded-full border-2 border-ink bg-night px-3 py-0.5 font-mono text-xs font-black text-moon">
                    {stop.time} · {stop.room}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  {TIMELINE.map((t, idx) => (
                    <button
                      key={t.time}
                      type="button"
                      onClick={() => setTimeIdx(idx)}
                      className={cx(
                        "flex-1 cursor-pointer rounded-full border-2 border-ink py-1.5 font-mono text-[10px] font-black transition sm:text-xs",
                        idx === timeIdx
                          ? t.alert
                            ? "bg-coral text-cream shadow-[0_3px_0_#1B1F3B]"
                            : "bg-ink text-mustard shadow-[0_3px_0_#1B1F3B]"
                          : "bg-cream text-ink hover:bg-moon",
                      )}
                    >
                      {t.time}
                    </button>
                  ))}
                </div>
                <div
                  className={cx(
                    "mt-3 rounded-2xl border-2 border-ink px-4 py-2.5 text-sm font-extrabold transition",
                    stop.alert ? "bg-coral text-cream" : "bg-cream text-ink",
                  )}
                >
                  {stop.line}
                </div>
              </div>
            </div>
          </div>

          {/* ---- FINALE: OBJECTION! SHOWDOWN + MORNING CLUE FRONT PAGE ---- */}
          <div className="flex flex-col items-center text-center">
            <div className="relative w-full max-w-3xl rounded-[2.6rem] border-[4px] border-ink bg-dusk p-6 text-cream shadow-[0_10px_0_#1B1F3B] sm:p-8">
              <span className="inline-block -rotate-2 rounded-full border-2 border-ink bg-coral px-4 py-1 font-mono text-xs font-black text-cream uppercase">
                12:35 AM · TEAM VOTE &amp; CONFRONTATION
              </span>
              <h3 className="mt-3 font-display text-3xl leading-none uppercase sm:text-5xl">
                {objected ? "OBJECTION! ALIBI SHATTERED!" : "Bring All 4 Screens Together"}
              </h3>
              <p className="mx-auto mt-2.5 max-w-lg text-sm font-bold text-cream/85 sm:text-base">
                {objected
                  ? "★★★ 3/3 Stars — The Morning Clue prints your team's front page! Ready for the real Case 001?"
                  : "In the real game, your whole squad votes on the proof and slams Objection! live."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {!objected ? (
                  <button
                    type="button"
                    onClick={() => setObjected(true)}
                    className="cursor-pointer rounded-full border-[3px] border-ink bg-coral px-8 py-4 font-display text-xl text-cream shadow-[0_6px_0_#1B1F3B,inset_0_-4px_0_#C94545] transition hover:-translate-y-1"
                  >
                    🔥 SLAM OBJECTION!
                  </button>
                ) : (
                  <Link
                    href={play.href}
                    className="inline-flex items-center rounded-full border-[3px] border-ink bg-mustard px-8 py-4 font-display text-xl text-ink shadow-[0_6px_0_#1B1F3B,inset_0_-4px_0_#D3922A] transition hover:-translate-y-1"
                  >
                    {play.label} →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Curved Wave into Night Case Ribbon */}
        <svg
          aria-hidden
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-12 w-full sm:h-16"
        >
          <path d="M0,45 C420,-10 1020,90 1440,30 L1440,80 L0,80 Z" fill="#12152B" />
        </svg>
      </section>

      {/* Opening Film Modal */}
      {filmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Case 001 opening film"
          className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-4 backdrop-blur-sm"
          onClick={() => setFilmOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border-[4px] border-ink bg-black shadow-[0_10px_0_#F2B33D]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFilmOpen(false)}
              aria-label="Close film"
              className="absolute top-3 right-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full border-[3px] border-ink bg-mustard text-xl font-black text-ink hover:bg-cream"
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
    </div>
  );
}
