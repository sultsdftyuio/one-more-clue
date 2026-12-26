"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useState } from "react";
import logoArt from "@/assets/art/logo-mark.webp";
import samArt from "@/assets/art/detectives/sam.webp";
import meiArt from "@/assets/art/detectives/mei.webp";
import aliArt from "@/assets/art/detectives/ali.webp";
import joArt from "@/assets/art/detectives/jo.webp";
import suspectIdle from "@/assets/art/suspect-circle-idle.webp";
import suspectShocked from "@/assets/art/suspect-circle-shocked.webp";
import poster001 from "@/assets/art/poster-case-001.webp";
import poster002 from "@/assets/art/poster-case-002.webp";
import poster003 from "@/assets/art/poster-case-003.webp";
import poster004 from "@/assets/art/poster-case-004.webp";
import plate001 from "@/assets/world/case-001/plate-map.webp";
import plate002 from "@/assets/world/case-002/plate-map.webp";
import plate003 from "@/assets/world/case-003/plate-map.webp";
import plate004 from "@/assets/world/case-004/plate-map.webp";
import { faq } from "@/data/faq";
import { castArt } from "@/lib/cast-art";
import { cx } from "@/lib/cx";
import { DetectiveRig } from "./DetectiveRigs";

type CaseItem = {
  id: string;
  code: string;
  name: string;
  title: string;
  badge: string;
  color: string;
  shade: string;
  poster: StaticImageData;
  plate: StaticImageData;
  film: string;
  filmPoster: string;
  href: string;
  blurb: string;
  cast: { key: string; name: string; role: string }[];
};

const CASES: CaseItem[] = [
  {
    id: "halden",
    code: "Case 001",
    name: "Halden Lab",
    title: "The Last Message",
    badge: "FREE",
    color: "#F2B33D",
    shade: "#D3922A",
    poster: poster001,
    plate: plate001,
    film: "/cinematics/case-001-wide.mp4",
    filmPoster: "/cinematics/case-001-wide.jpg",
    href: "/new/case-001",
    blurb: "A prototype vanishes before tomorrow's demo — and the clock in the corner disagrees with the alibi.",
    cast: [
      { key: "c001-priya", name: "Priya", role: "Researcher" },
      { key: "c001-squires", name: "Squires", role: "Director" },
      { key: "c001-ozzy", name: "Ozzy", role: "Security" },
      { key: "c001-rena", name: "Rena", role: "Engineer" },
    ],
  },
  {
    id: "knht",
    code: "Case 002",
    name: "KNHT 99.1 FM",
    title: "Dead Air",
    badge: "RADIO",
    color: "#3FB8AF",
    shade: "#2E918A",
    poster: poster002,
    plate: plate002,
    film: "/cinematics/case-002-wide.mp4",
    filmPoster: "/cinematics/case-002-wide.jpg",
    href: "/host?case=case-002",
    blurb: "Nine minutes of midnight silence on air. When the red light returns, a £5,000 jackpot is gone.",
    cast: [
      { key: "c002-vince", name: "Vince", role: "Host" },
      { key: "c002-tess", name: "Tess", role: "Producer" },
      { key: "c002-gus", name: "Gus", role: "Engineer" },
      { key: "c002-darla", name: "Darla", role: "DJ" },
    ],
  },
  {
    id: "maison",
    code: "Case 003",
    name: "Maison Lune",
    title: "The Last Course",
    badge: "BISTRO",
    color: "#EF5B5B",
    shade: "#C94545",
    poster: poster003,
    plate: plate003,
    film: "/cinematics/case-003-wide.mp4",
    filmPoster: "/cinematics/case-003-wide.jpg",
    href: "/host?case=case-003",
    blurb: "A feared restaurant critic collapses right after dessert. Upstairs, four people touched that plate.",
    cast: [
      { key: "c003-amelie", name: "Amélie", role: "Head Chef" },
      { key: "c003-bertrand", name: "Bertrand", role: "Owner" },
      { key: "c003-olu", name: "Olu", role: "Sommelier" },
      { key: "c003-ruth", name: "Ruth", role: "Pastry" },
    ],
  },
  {
    id: "pinecrest",
    code: "Case 004",
    name: "Pinecrest Lodge",
    title: "Snowed In",
    badge: "LODGE",
    color: "#9B87F5",
    shade: "#7A66D6",
    poster: poster004,
    plate: plate004,
    film: "/cinematics/case-004-wide.mp4",
    filmPoster: "/cinematics/case-004-wide.jpg",
    href: "/host?case=case-004",
    blurb: "The mountain lights die for two minutes — and a priceless diamond vanishes without leaving the lodge.",
    cast: [
      { key: "c004-otto", name: "Otto", role: "Owner" },
      { key: "c004-lily", name: "Lily", role: "Guest" },
      { key: "c004-reginald", name: "Reginald", role: "Auctioneer" },
      { key: "c004-greta", name: "Greta", role: "Guide" },
    ],
  },
];

const LESSON_STEPS = [
  {
    stepLabel: "STEP 1 OF 2 · SAM (INTERVIEWER)",
    prompt: "Which detail should you pass to your Tech teammate?",
    quote: "\"I dropped the crate at 8:50 PM, parked Van #12, and drove straight home!\"",
    options: [
      { id: "time", num: "1", label: "8:50 PM", correct: false, hint: "8:50 PM matches the lobby clipboard — look for a number Tech can use!" },
      { id: "van", num: "2", label: "Van #12", correct: true, hint: "Nice! You passed '12' to Jo's screen. Hit Continue to unlock the gate cam!" },
      { id: "crate", num: "3", label: "The crate", correct: false, hint: "The delivery checks out — check what vehicle he was driving." },
      { id: "home", num: "4", label: "Straight home", correct: false, hint: "Suspicious, yes — but we need an ID to check the gate camera!" },
    ],
  },
  {
    stepLabel: "STEP 2 OF 2 · JO (TECH)",
    prompt: "Sam sent you 'Van #12'. Which log proves Ollie lied?",
    quote: "\"NORTH GATE CAMERA DECRYPTED — PICK THE CONTRADICTION:\"",
    options: [
      { id: "830", num: "1", label: "8:30 PM · Delivery", correct: false, hint: "That's when he arrived — look for a timestamp after 8:50 PM!" },
      { id: "850", num: "2", label: "8:50 PM · Signed out", correct: false, hint: "He already admitted leaving at 8:50 — what happened next?" },
      { id: "917", num: "3", label: "9:17 PM · Van #12 Swipe", correct: true, hint: "Busted! Van #12 swiped right back through North Gate at 9:17 PM!" },
      { id: "rain", num: "4", label: "11:00 PM · Rainstorm", correct: false, hint: "Weather log only — look for Van #12's badge swipe!" },
    ],
  },
] as const;

const PATH_NODES = [
  {
    id: "sam",
    name: "Sam · Interviewer",
    role: "Interviewer",
    img: samArt,
    color: "#9B87F5",
    shade: "#7A66D6",
    xClass: "-translate-x-10",
    tool: "Questions & Alibis",
    handoff: "Finds vehicle IDs & sore spots for Tech",
    title: "Crack shaky alibis",
    example: "Pull suspects aside, tap suspicious words in their story, and make them slip up live.",
  },
  {
    id: "jo",
    name: "Jo · Tech",
    role: "Tech",
    img: joArt,
    color: "#3FB8AF",
    shade: "#2E918A",
    xClass: "translate-x-10",
    tool: "Logs & CCTV",
    handoff: "Unlocks timestamps & cameras for Photo",
    title: "Hack logs & CCTV",
    example: "Punch in codes your teammates discover to decrypt badge swipes, laptops, and gate cameras.",
  },
  {
    id: "mei",
    name: "Mei · Photographer",
    role: "Photographer",
    img: meiArt,
    color: "#EF5B5B",
    shade: "#C94545",
    xClass: "-translate-x-10",
    tool: "Lens & Flash",
    handoff: "Pins visual proof for the Archivist",
    title: "Zoom & flash hidden clues",
    example: "Flash dark corners, zoom deep into crime-scene photos, and overlay old shots on live rooms.",
  },
  {
    id: "ali",
    name: "Ali · Archivist",
    role: "Archivist",
    img: aliArt,
    color: "#F2B33D",
    shade: "#D3922A",
    xClass: "translate-x-10",
    tool: "Wall & Rewind",
    handoff: "Proves the contradiction for Objection!",
    title: "Rewind the whole night",
    example: "Pin clues onto the team Evidence Wall and scrub time to watch suspects contradict themselves.",
  },
] as const;

export function DuolingoLanding({ play }: { play: { href: string; label: string } }) {
  // 2-step Duolingo Lesson state
  const [lessonIdx, setLessonIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [lessonDone, setLessonDone] = useState(false);

  // Winding Skill Path state
  const [activeNode, setActiveNode] = useState<(typeof PATH_NODES)[number]["id"]>("sam");

  // Squad Card state
  const [playMode, setPlayMode] = useState<"apart" | "couch">("apart");
  const [seatJoined, setSeatJoined] = useState(false);
  const [copied, setCopied] = useState(false);

  // Cases Showcase state
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [rattled, setRattled] = useState<Record<string, boolean>>({});
  const [filmIdx, setFilmIdx] = useState<number | null>(null);

  // FAQ
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const step = LESSON_STEPS[lessonIdx] ?? LESSON_STEPS[0];
  const selectedOption = step.options.find((o) => o.id === pickedOpt) ?? null;
  const isRight = Boolean(checked && selectedOption?.correct);
  const progressPct = lessonDone ? 100 : lessonIdx === 0 ? (isRight ? 50 : 18) : isRight ? 100 : 65;

  const currentNode = PATH_NODES.find((n) => n.id === activeNode) ?? PATH_NODES[0];
  const activeCase = CASES[activeCaseIdx] ?? CASES[0];
  const filmCase = filmIdx !== null ? CASES[filmIdx] : null;

  const handleLessonAction = () => {
    if (!checked) {
      setChecked(true);
      return;
    }
    if (isRight) {
      if (lessonIdx < LESSON_STEPS.length - 1) {
        setLessonIdx((i) => i + 1);
        setPickedOpt(null);
        setChecked(false);
      } else {
        setLessonDone(true);
      }
    } else {
      setChecked(false);
    }
  };

  const resetLesson = () => {
    setLessonIdx(0);
    setPickedOpt(null);
    setChecked(false);
    setLessonDone(false);
  };

  const copyCode = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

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
    <div className="min-h-screen bg-[#FFF8EC] text-[#3C3C3C]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ==================== 1. CLEAN DUOLINGO STICKY HEADER ==================== */}
      <header className="sticky top-0 z-40 border-b-2 border-[#EBD9B8] bg-[#FFF8EC]/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src={logoArt} alt="" sizes="42px" priority className="size-10" />
            <span className="font-display text-2xl tracking-tight text-coral">One More Clue</span>
          </Link>

          <div className="flex items-center gap-4">
            <a
              href="#cases"
              className="hidden text-xs font-extrabold tracking-wider text-[#8C7B65] uppercase transition hover:text-ink md:inline-block"
            >
              4 Cases
            </a>
            <Link
              href="/host#join"
              className="hidden text-xs font-extrabold tracking-wider text-[#8C7B65] uppercase transition hover:text-ink sm:inline-block"
            >
              Have a code?
            </Link>
            <Link
              href={play.href}
              className="rounded-xl bg-teal px-4 py-2.5 text-xs font-black tracking-wider text-white uppercase shadow-[0_4px_0_#2E918A] transition hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_#2E918A]"
            >
              Play Free
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ==================== 2. LUSH FULL-SCALE DUOLINGO HERO ==================== */}
        <section
          className="relative overflow-hidden"
          style={{
            background:
              "radial-gradient(circle at 18% 25%, #F2B33D33 0%, transparent 45%), radial-gradient(circle at 85% 20%, #3FB8AF2E 0%, transparent 45%), radial-gradient(circle at 75% 85%, #9B87F526 0%, transparent 45%), #FFF8EC",
          }}
        >
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12">
          {/* Left: Lush Layered Live Film Phone + Floating Detectives + UI Badges */}
          <div className="relative flex items-center justify-center lg:col-span-6">
            <div className="relative flex w-full max-w-[480px] items-center justify-center py-6">
              {/* Soft colorful backdrop glow */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-4 rounded-full opacity-25 blur-3xl"
                style={{
                  background:
                    "radial-gradient(circle at 30% 35%, #F2B33D 0%, transparent 55%), radial-gradient(circle at 75% 65%, #3FB8AF 0%, transparent 55%)",
                }}
              />

              {/* Left Floating Characters (Sam & Mei) — Full 2.5D Rigged Mascots! */}
              <div className="relative z-20 -mr-4 hidden flex-col items-center gap-3 sm:flex">
                <div className="flex flex-col items-center -rotate-3">
                  <DetectiveRig role="sam" size="lg" />
                  <span className="-mt-1 rounded-full bg-lilac px-3 py-0.5 text-[11px] font-black text-white uppercase shadow-[0_3px_0_#7A66D6]">
                    Sam
                  </span>
                </div>
                <div className="flex flex-col items-center rotate-3">
                  <DetectiveRig role="mei" size="lg" />
                  <span className="-mt-1 rounded-full bg-coral px-3 py-0.5 text-[11px] font-black text-white uppercase shadow-[0_3px_0_#C94545]">
                    Mei
                  </span>
                </div>
              </div>

              {/* Center Sleek Phone Playing Real Case 001 Opening Film (Muted Loop!) */}
              <div className="relative z-10 w-[230px] overflow-hidden rounded-[2.2rem] border-[6px] border-[#1B1F3B] bg-[#12152B] shadow-[0_14px_30px_rgba(27,31,59,0.22)] sm:w-[250px]">
                <div className="flex items-center justify-between bg-[#1B1F3B] px-4 py-2 text-[10px] font-black text-cream/80">
                  <span>12:40 AM</span>
                  <span className="rounded-full bg-coral px-2 py-0.5 text-[9px] text-white">CASE 001</span>
                </div>
                <video
                  src="/cinematics/case-001.mp4"
                  poster="/cinematics/case-001.jpg"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="aspect-[9/14] w-full bg-black object-cover"
                />
                <button
                  type="button"
                  onClick={() => setFilmIdx(0)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 bg-mustard py-2.5 text-xs font-black tracking-wider text-ink uppercase transition hover:brightness-105"
                >
                  <span>🔊</span> Watch with sound
                </button>
              </div>

              {/* Right Floating Characters (Jo & Ali) — Full 2.5D Rigged Mascots! */}
              <div className="relative z-20 -ml-4 hidden flex-col items-center gap-3 sm:flex">
                <div className="flex flex-col items-center rotate-3">
                  <DetectiveRig role="jo" size="lg" />
                  <span className="-mt-1 rounded-full bg-teal px-3 py-0.5 text-[11px] font-black text-white uppercase shadow-[0_3px_0_#2E918A]">
                    Jo
                  </span>
                </div>
                <div className="flex flex-col items-center -rotate-3">
                  <DetectiveRig role="ali" size="lg" />
                  <span className="-mt-1 rounded-full bg-mustard px-3 py-0.5 text-[11px] font-black text-ink uppercase shadow-[0_3px_0_#D3922A]">
                    Ali
                  </span>
                </div>
              </div>

              {/* Floating Top-Left Live Badge */}
              <div className="absolute top-0 left-2 z-30 flex items-center gap-1.5 rounded-2xl border-2 border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-black text-[#4B4B4B] shadow-[0_3px_0_#E5E5E5]">
                <span className="size-2 animate-pulse rounded-full bg-teal" />
                2–4 Phones · Co-op
              </div>

              {/* Floating Bottom-Right Star Badge */}
              <div className="absolute right-2 bottom-0 z-30 rounded-2xl border-2 border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-black text-mustard-dk shadow-[0_3px_0_#E5E5E5]">
                ★★★ Free Case 001
              </div>
            </div>
          </div>

          {/* Right: Crisp Duolingo Headline + Tactile Stacked 3D Buttons */}
          <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-mustard/20 px-3.5 py-1 text-xs font-black tracking-wider text-mustard-dk uppercase">
              Browser Mystery · No Download
            </span>

            <h1 className="mt-4 max-w-lg font-display text-4xl leading-[1.08] text-[#4B4B4B] sm:text-5xl">
              The free, fun, and thrilling way to crack mysteries with friends!
            </h1>

            <p className="mt-4 max-w-md text-base leading-relaxed font-bold text-[#777777]">
              Everyone gets a different detective tool on their own phone. Pass clues, catch contradictions, and expose the liar together.
            </p>

            <div className="mt-7 flex w-full max-w-[350px] flex-col gap-3">
              <Link
                href={play.href}
                className="flex h-[54px] w-full items-center justify-center rounded-2xl bg-coral text-sm font-black tracking-wider text-white uppercase shadow-[0_4px_0_#C94545] transition hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#C94545]"
              >
                Get Started — Case 001 Free
              </Link>
              <Link
                href="/host#join"
                className="flex h-[54px] w-full items-center justify-center rounded-2xl border-2 border-[#E5E5E5] bg-white text-sm font-black tracking-wider text-teal uppercase shadow-[0_4px_0_#E5E5E5] transition hover:bg-[#F7F7F7] active:translate-y-[3px] active:shadow-[0_1px_0_#E5E5E5]"
              >
                I already have a room code
              </Link>
            </div>
          </div>
        </div>
        </section>

        {/* ==================== 3. BOLD NIGHT-INK HORIZONTAL CASE BAR ==================== */}
        <div className="border-y-2 border-ink bg-ink text-cream">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 overflow-x-auto px-4 py-4 sm:px-6">
            {CASES.map((c, idx) => (
              <a
                key={c.id}
                href="#cases"
                onClick={() => setActiveCaseIdx(idx)}
                className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-1.5 transition hover:bg-dusk"
              >
                <span
                  className="grid size-8 place-items-center rounded-lg text-xs font-black text-ink shadow-[0_3px_0_rgba(0,0,0,0.3)]"
                  style={{ backgroundColor: c.color }}
                >
                  0{idx + 1}
                </span>
                <div className="leading-tight">
                  <div className="text-xs font-black tracking-wider text-cream uppercase">{c.name}</div>
                  <div className="text-[10px] font-bold text-cream/60">{c.title}</div>
                </div>
                {c.badge === "FREE" && (
                  <span className="rounded-md bg-mustard px-1.5 py-0.5 text-[10px] font-black text-ink">
                    FREE
                  </span>
                )}
              </a>
            ))}
          </div>
        </div>

        {/* ==================== 4. SECTION 1: 2-STEP INTERACTIVE DUOLINGO LESSON ==================== */}
        <section className="bg-[#FFF4E0]">
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-4xl leading-[1.06] text-coral sm:text-5xl">
              free. fun. unforgettable.
            </h2>
            <p className="mt-5 text-base leading-relaxed font-bold text-[#777777]">
              Playing One More Clue feels like stepping into a bite-sized whodunit on your phone. What you uncover unlocks the very next lead on your friend&apos;s screen — try a 2-step clue chain right here!
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border-2 border-[#E5E5E5] bg-white shadow-[0_6px_0_#E5E5E5]">
              {/* Top Progress Header */}
              <div className="flex items-center gap-3 border-b-2 border-[#F0F0F0] px-5 py-3.5">
                <span className="text-[11px] font-black tracking-wider text-[#AFAFAF] uppercase">
                  {lessonDone ? "CLUE CHAIN COMPLETE!" : step.stepLabel}
                </span>
                <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#E5E5E5]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: lessonDone || isRight ? "#3FB8AF" : "#F2B33D",
                    }}
                  />
                </div>
                <span className="text-xs font-black text-coral">♥ 3</span>
              </div>

              {lessonDone ? (
                <div className="p-8 text-center">
                  <div className="mx-auto flex max-w-xs justify-center gap-2">
                    <Image src={samArt} alt="" sizes="56px" className="w-14" />
                    <Image src={joArt} alt="" sizes="56px" className="w-14" />
                  </div>
                  <div className="mt-4 text-xs font-black tracking-wider text-teal-dk uppercase">
                    ★★★ ALIBI SHATTERED!
                  </div>
                  <h3 className="mt-1 font-display text-3xl text-[#4B4B4B]">
                    That&apos;s how a team cracks a case!
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm font-bold text-[#777777]">
                    Ready to try the real Case 001 with 7 rooms, 4 suspects, and an opening film?
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link
                      href={play.href}
                      className="rounded-2xl bg-coral px-6 py-3 text-xs font-black tracking-wider text-white uppercase shadow-[0_4px_0_#C94545]"
                    >
                      Play Case 001 Free →
                    </Link>
                    <button
                      type="button"
                      onClick={resetLesson}
                      className="cursor-pointer rounded-2xl border-2 border-[#E5E5E5] bg-white px-5 py-3 text-xs font-black tracking-wider text-[#777777] uppercase shadow-[0_4px_0_#E5E5E5]"
                    >
                      Replay
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-5 sm:p-6">
                    <p className="text-lg font-extrabold text-[#3C3C3C]">{step.prompt}</p>

                    <div className="mt-4 flex items-center gap-4">
                      <Image
                        src={lessonIdx === 0 ? (isRight ? suspectShocked : suspectIdle) : joArt}
                        alt=""
                        sizes="64px"
                        className="size-16 shrink-0 object-contain"
                      />
                      <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] px-4 py-3 text-sm font-extrabold text-[#4B4B4B]">
                        {step.quote}
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {step.options.map((opt) => {
                        const selected = pickedOpt === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setPickedOpt(opt.id);
                              setChecked(false);
                            }}
                            className={cx(
                              "flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-extrabold transition active:translate-y-[2px]",
                              selected
                                ? "border-teal bg-teal/10 text-teal-dk shadow-[0_3px_0_#3FB8AF]"
                                : "border-[#E5E5E5] bg-white text-[#4B4B4B] shadow-[0_3px_0_#E5E5E5] hover:bg-[#F7F7F7]",
                            )}
                          >
                            <span
                              className={cx(
                                "grid size-7 shrink-0 place-items-center rounded-lg border-2 text-xs font-black",
                                selected ? "border-teal text-teal-dk" : "border-[#E5E5E5] text-[#AFAFAF]",
                              )}
                            >
                              {opt.num}
                            </span>
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Check / Continue Bar */}
                  <div
                    className={cx(
                      "flex flex-wrap items-center justify-between gap-3 border-t-2 px-5 py-4 transition-colors",
                      !checked
                        ? "border-[#E5E5E5] bg-white"
                        : isRight
                          ? "border-teal/30 bg-teal/15"
                          : "border-coral/30 bg-coral/15",
                    )}
                  >
                    <div className="min-w-0 flex-1 text-sm font-extrabold">
                      {!checked ? (
                        <span className="text-[#AFAFAF]">Select an answer and tap Check</span>
                      ) : isRight ? (
                        <span className="text-teal-dk">✓ {selectedOption?.hint}</span>
                      ) : (
                        <span className="text-coral-dk">✗ {selectedOption?.hint}</span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!pickedOpt}
                      onClick={handleLessonAction}
                      className={cx(
                        "cursor-pointer rounded-2xl px-6 py-2.5 text-xs font-black tracking-wider uppercase transition active:translate-y-[2px]",
                        !pickedOpt
                          ? "cursor-not-allowed bg-[#E5E5E5] text-[#AFAFAF]"
                          : isRight
                            ? "bg-teal text-white shadow-[0_4px_0_#2E918A]"
                            : "bg-coral text-white shadow-[0_4px_0_#C94545]",
                      )}
                    >
                      {!checked ? "Check" : isRight ? "Continue →" : "Try again"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        </section>

        {/* ==================== 5. SECTION 2: 4 ANIMATED DETECTIVE ROLE CARDS (NO CIRCLES!) ==================== */}
        <section className="border-t-2 border-[#E5DCFF] bg-[#F2ECFF]">
          <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12">
            {/* Left: 2x2 Tactile Animated Character Cards (Clean Rounded Cards, Zero Weird Circles) */}
            <div className="order-2 lg:order-1 lg:col-span-5">
              <div className="grid grid-cols-2 gap-3.5">
                {PATH_NODES.map((node, idx) => {
                  const active = node.id === activeNode;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setActiveNode(node.id)}
                      className={cx(
                        "group relative flex cursor-pointer flex-col items-center rounded-3xl border-2 p-4 text-center transition active:translate-y-[2px]",
                        active
                          ? "bg-white shadow-[0_6px_0_rgba(0,0,0,0.12)]"
                          : "border-[#E5DCFF] bg-white/85 shadow-[0_4px_0_#E5DCFF] hover:-translate-y-0.5 hover:bg-white",
                      )}
                      style={
                        active
                          ? { borderColor: node.color, boxShadow: `0 6px 0 ${node.shade}` }
                          : undefined
                      }
                    >
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase"
                        style={{
                          backgroundColor: active ? node.color : "#F2ECFF",
                          color: active ? (node.id === "ali" ? "#1B1F3B" : "#FFFFFF") : "#7A66D6",
                        }}
                      >
                        0{idx + 1} · {node.role}
                      </span>

                      <div className="my-1">
                        <DetectiveRig role={node.id} size="lg" active={active} interactive={false} />
                      </div>

                      <span className="font-display text-lg leading-none text-[#4B4B4B]">
                        {node.name.split(" · ")[0]}
                      </span>
                      <span className="mt-1 text-[11px] font-bold text-[#8B80A3]">{node.tool}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Headline + Rich Animated Role Spotlight Card */}
            <div className="order-1 lg:order-2 lg:col-span-7">
              <h2 className="font-display text-4xl leading-[1.06] text-lilac sm:text-5xl">
                four phones. four superpowers.
              </h2>
              <p className="mt-4 text-base leading-relaxed font-bold text-[#6E6580]">
                Nobody gets the whole picture. Tap any detective to see their unique tool and how their clues unlock the next step for your squad.
              </p>

              {/* Rich Duolingo Unit Card with Large Live Animated Character */}
              <div className="mt-7 overflow-hidden rounded-3xl border-2 border-[#E5E5E5] bg-white shadow-[0_6px_0_#E5E5E5]">
                <div
                  className="flex items-center justify-between gap-4 px-6 py-5 transition-colors duration-200"
                  style={{
                    backgroundColor: currentNode.color,
                    color: currentNode.id === "ali" ? "#1B1F3B" : "#FFFFFF",
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div className="shrink-0">
                      <DetectiveRig role={currentNode.id} size="xl" active />
                    </div>
                    <div>
                      <div className="text-[11px] font-black tracking-wider uppercase opacity-85">
                        {currentNode.name}
                      </div>
                      <div className="font-display text-2xl leading-tight sm:text-3xl">{currentNode.title}</div>
                    </div>
                  </div>
                  <span className="hidden rounded-xl bg-black/15 px-3 py-1 text-xs font-black uppercase sm:inline-block">
                    {currentNode.tool}
                  </span>
                </div>

                <div className="p-6">
                  <p className="text-base leading-relaxed font-bold text-[#4B4B4B]">
                    {currentNode.example}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#F0F0F0] bg-[#FAFAFA] px-4 py-3">
                    <div>
                      <div className="text-[10px] font-black tracking-wider text-[#AFAFAF] uppercase">
                        TEAM HANDOFF
                      </div>
                      <div className="text-sm font-extrabold text-[#4B4B4B]">{currentNode.handoff}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const i = PATH_NODES.findIndex((n) => n.id === activeNode);
                        const next = PATH_NODES[(i + 1) % PATH_NODES.length];
                        setActiveNode(next.id);
                      }}
                      className="cursor-pointer rounded-xl border-2 border-[#E5E5E5] bg-white px-4 py-2 text-xs font-black tracking-wider text-[#4B4B4B] uppercase shadow-[0_3px_0_#E5E5E5] transition hover:bg-[#F7F7F7] active:translate-y-[2px]"
                    >
                      Next role →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6. SECTION 3: FRIEND-QUEST SQUAD LOBBY ==================== */}
        <section className="border-t-2 border-[#D2F2EE] bg-[#EAF9F7]">
          <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-4xl leading-[1.06] text-teal sm:text-5xl">
                play together, anywhere
              </h2>
              <p className="mt-5 text-base leading-relaxed font-bold text-[#777777]">
                Share one invite link and everyone joins from their phone browser — no downloads or accounts. Play in the same living room or over built-in voice chat.
              </p>

              {/* Mode Switcher Pills */}
              <div className="mt-6 inline-flex rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-1">
                <button
                  type="button"
                  onClick={() => setPlayMode("apart")}
                  className={cx(
                    "cursor-pointer rounded-xl px-4 py-2 text-xs font-black tracking-wider uppercase transition",
                    playMode === "apart" ? "bg-white text-teal-dk shadow-sm" : "text-[#777777]",
                  )}
                >
                  Apart (Voice Chat)
                </button>
                <button
                  type="button"
                  onClick={() => setPlayMode("couch")}
                  className={cx(
                    "cursor-pointer rounded-xl px-4 py-2 text-xs font-black tracking-wider uppercase transition",
                    playMode === "couch" ? "bg-white text-coral shadow-sm" : "text-[#777777]",
                  )}
                >
                  Same Room
                </button>
              </div>
              <p className="mt-3 text-xs font-bold text-[#777777]">
                {playMode === "apart"
                  ? "Everyone watches on their own phone and talks over built-in voice chat."
                  : "Film and music play on the host's phone so nothing echoes in the room."}
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border-2 border-[#E5E5E5] bg-white p-6 shadow-[0_6px_0_#E5E5E5]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-black tracking-wider text-[#AFAFAF] uppercase">
                      LIVE ROOM INVITE
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="font-display text-2xl text-[#4B4B4B]">HALD</span>
                      <button
                        type="button"
                        onClick={copyCode}
                        className="cursor-pointer rounded-lg border-2 border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-1 text-[10px] font-black text-[#4B4B4B] uppercase hover:bg-white"
                      >
                        {copied ? "Copied ✓" : "Copy Link"}
                      </button>
                    </div>
                  </div>
                  <span className="rounded-xl bg-teal/15 px-3 py-1 text-xs font-black text-teal-dk">
                    {seatJoined ? "4 / 4 READY!" : "3 / 4 SEATED"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-4 gap-3">
                  {[
                    { name: "Sam", img: samArt, bg: "#9B87F5" },
                    { name: "Mei", img: meiArt, bg: "#EF5B5B" },
                    { name: "Ali", img: aliArt, bg: "#F2B33D" },
                  ].map((s) => (
                    <div
                      key={s.name}
                      className="flex flex-col items-center rounded-2xl border-2 border-[#E5E5E5] bg-[#F7F7F7] p-3"
                    >
                      <div className="size-12 overflow-hidden rounded-full" style={{ backgroundColor: s.bg }}>
                        <Image src={s.img} alt={s.name} sizes="48px" className="h-full w-full object-contain pt-1" />
                      </div>
                      <span className="mt-2 text-xs font-black text-[#4B4B4B]">{s.name}</span>
                      <span className="text-[10px] font-bold text-teal-dk">Ready ✓</span>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => setSeatJoined((v) => !v)}
                    className={cx(
                      "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 p-3 transition active:translate-y-[2px]",
                      seatJoined
                        ? "border-teal bg-teal/10 shadow-[0_3px_0_#3FB8AF]"
                        : "border-dashed border-[#CCCCCC] bg-white hover:bg-[#F7F7F7]",
                    )}
                  >
                    {seatJoined ? (
                      <>
                        <div className="size-12 overflow-hidden rounded-full bg-teal">
                          <Image src={joArt} alt="You" sizes="48px" className="h-full w-full object-contain pt-1" />
                        </div>
                        <span className="mt-2 text-xs font-black text-teal-dk">You!</span>
                        <span className="text-[10px] font-bold text-teal-dk">Ready ✓</span>
                      </>
                    ) : (
                      <>
                        <span className="grid size-11 place-items-center rounded-full bg-teal text-xl font-black text-white shadow-[0_3px_0_#2E918A]">
                          +
                        </span>
                        <span className="mt-2 text-xs font-black text-[#4B4B4B]">Sit here</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#F7F7F7] p-3.5">
                  <span className="text-xs font-black text-[#777777] uppercase">SQUAD READY</span>
                  <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-[#E5E5E5]">
                    <div
                      className="h-full rounded-full bg-teal transition-all duration-300"
                      style={{ width: seatJoined ? "100%" : "75%" }}
                    />
                  </div>
                  <span className="text-xs font-black text-mustard-dk">★★★</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 7. BRIGHT SUNLIT 4-CASE SHOWCASE ==================== */}
        <section
          id="cases"
          className="border-t-2 border-[#FFDCD0] py-20 text-[#3C3C3C]"
          style={{
            background:
              "radial-gradient(circle at 18% 20%, #F2B33D29 0%, transparent 45%), radial-gradient(circle at 82% 80%, #EF5B5B22 0%, transparent 45%), #FFF0E8",
          }}
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <span className="inline-block rounded-xl bg-coral/15 px-3 py-1 text-xs font-black tracking-wider text-coral-dk uppercase">
                SEASON 1 · 4 HAND-PAINTED WORLDS
              </span>
              <h2 className="mt-3 font-display text-4xl leading-none text-[#4B4B4B] sm:text-5xl">
                Four buildings to step inside
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base font-bold text-[#777777]">
                Case 001 is completely free. For Cases 002–004, only the host buys — friends always join free with your link.
              </p>
            </div>

            {/* 4 Tactile 3D Case Tabs */}
            <div className="mt-8 flex flex-wrap justify-center gap-2.5">
              {CASES.map((c, idx) => {
                const on = idx === activeCaseIdx;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCaseIdx(idx)}
                    className={cx(
                      "cursor-pointer rounded-2xl border-2 px-5 py-2.5 text-xs font-black tracking-wider uppercase transition active:translate-y-[2px]",
                      on
                        ? "border-transparent text-white"
                        : "border-[#E5E5E5] bg-white text-[#777777] shadow-[0_4px_0_#E5E5E5] hover:bg-[#FAFAFA]",
                    )}
                    style={
                      on
                        ? {
                            backgroundColor: c.color,
                            color: c.id === "halden" ? "#1B1F3B" : "#FFFFFF",
                            boxShadow: `0 4px 0 ${c.shade}`,
                          }
                        : undefined
                    }
                  >
                    {c.code} · {c.name}
                  </button>
                );
              })}
            </div>

            {/* Bright Crisp White Showcase Card */}
            <div className="mt-8 overflow-hidden rounded-3xl border-2 border-[#E5E5E5] bg-white p-6 shadow-[0_6px_0_#E5E5E5] sm:p-8">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                {/* Painted Building Preview + Mini Poster */}
                <div className="relative lg:col-span-6">
                  <div className="overflow-hidden rounded-2xl border-2 border-[#E5E5E5] bg-[#12152B] shadow-md">
                    <Image
                      src={activeCase.plate}
                      alt={activeCase.name}
                      sizes="(min-width: 1024px) 480px, 100vw"
                      className="h-56 w-full object-cover sm:h-64"
                    />
                  </div>
                  <Image
                    src={activeCase.poster}
                    alt={activeCase.title}
                    sizes="96px"
                    className="absolute -bottom-4 left-4 hidden w-24 rounded-xl border-2 border-white shadow-xl sm:block"
                  />
                </div>

                {/* Case Details + Rattlable Suspects */}
                <div className="lg:col-span-6">
                  <span
                    className="inline-block rounded-lg px-2.5 py-0.5 text-xs font-black uppercase"
                    style={{
                      backgroundColor: activeCase.color,
                      color: activeCase.id === "halden" ? "#1B1F3B" : "#FFFFFF",
                    }}
                  >
                    {activeCase.code} · {activeCase.badge}
                  </span>
                  <h3 className="mt-2 font-display text-3xl text-[#4B4B4B] sm:text-4xl">
                    {activeCase.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed font-bold text-[#777777] sm:text-base">
                    {activeCase.blurb}
                  </p>

                  {/* 4 Interactive Rattlable Suspects */}
                  <div className="mt-4">
                    <div className="mb-2 text-[10px] font-black tracking-wider text-[#AFAFAF] uppercase">
                      4 SUSPECTS · TAP ANYONE TO RATTLE THEM
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {activeCase.cast.map((p) => {
                        const isShocked = Boolean(rattled[p.key]);
                        const art = castArt[p.key]?.[isShocked ? "shocked" : "idle"];
                        return (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => setRattled((r) => ({ ...r, [p.key]: !r[p.key] }))}
                            className={cx(
                              "flex cursor-pointer flex-col items-center rounded-2xl border-2 p-2 transition hover:-translate-y-0.5 active:translate-y-[1px]",
                              isShocked
                                ? "border-coral bg-coral/10 shadow-[0_3px_0_#EF5B5B]"
                                : "border-[#E5E5E5] bg-[#FAFAFA] shadow-[0_3px_0_#E5E5E5] hover:bg-white",
                            )}
                          >
                            {art && <Image src={art} alt={p.name} sizes="48px" className="size-11 object-contain" />}
                            <span className={cx("mt-1 text-[11px] font-black", isShocked ? "text-coral-dk" : "text-[#4B4B4B]")}>
                              {isShocked ? "Rattled!" : p.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={activeCase.id === "halden" ? play.href : activeCase.href}
                      className="flex h-[50px] items-center rounded-2xl px-6 text-sm font-black tracking-wider uppercase transition hover:brightness-105 active:translate-y-[2px]"
                      style={{
                        backgroundColor: activeCase.color,
                        color: activeCase.id === "halden" ? "#1B1F3B" : "#FFFFFF",
                        boxShadow: `0 4px 0 ${activeCase.shade}`,
                      }}
                    >
                      {activeCase.id === "halden" ? "Play Case 001 Free →" : `Explore ${activeCase.name} →`}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setFilmIdx(activeCaseIdx)}
                      className="flex h-[50px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#E5E5E5] bg-white px-5 text-sm font-black tracking-wider text-[#4B4B4B] uppercase shadow-[0_4px_0_#E5E5E5] transition hover:bg-[#F7F7F7] active:translate-y-[2px]"
                    >
                      ▶ Opening Film
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 8. CLEAN FAQ ACCORDION ==================== */}
        <section id="questions" className="bg-[#FFF4E0]">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 className="text-center font-display text-3xl text-ink sm:text-4xl">
            Good questions
          </h2>
          <div className="mt-8 space-y-3">
            {faq.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full cursor-pointer rounded-2xl border-2 border-[#EBD9B8] bg-white p-5 text-left shadow-[0_3px_0_#EBD9B8] transition hover:bg-[#FFFDF8]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-base font-extrabold text-[#4B4B4B]">{item.q}</span>
                    <span className="text-xl font-black text-teal">{open ? "−" : "+"}</span>
                  </div>
                  {open && (
                    <p className="mt-3 text-sm leading-relaxed font-bold text-[#777777]">{item.a}</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        </section>

        {/* ==================== 9. JOYFUL DUOLINGO CLOSING BANNER ==================== */}
        <section className="bg-teal px-4 py-20 text-center text-white sm:px-6">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto flex max-w-lg items-end justify-center gap-3">
              <DetectiveRig role="sam" size="lg" />
              <DetectiveRig role="jo" size="lg" />
              <DetectiveRig role="mei" size="lg" />
              <DetectiveRig role="ali" size="lg" />
            </div>
            <h2 className="mt-6 font-display text-4xl leading-tight sm:text-5xl">
              Crack a mystery tonight with One More Clue
            </h2>
            <div className="mt-8 flex justify-center">
              <Link
                href={play.href}
                className="flex h-[54px] items-center rounded-2xl bg-mustard px-8 text-sm font-black tracking-wider text-ink uppercase shadow-[0_4px_0_#D3922A] transition hover:brightness-105 active:translate-y-[3px] active:shadow-[0_1px_0_#D3922A]"
              >
                Get Started — Free
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Per-case opening film modal */}
      {filmCase && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${filmCase.title} opening film`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setFilmIdx(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFilmIdx(null)}
              aria-label="Close film"
              className="absolute top-3 right-3 z-10 grid size-10 cursor-pointer place-items-center rounded-full bg-white text-xl font-black text-[#4B4B4B] shadow"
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
    </div>
  );
}
