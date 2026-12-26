"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import samArt from "@/assets/art/detectives/sam.webp";
import meiArt from "@/assets/art/detectives/mei.webp";
import aliArt from "@/assets/art/detectives/ali.webp";
import joArt from "@/assets/art/detectives/jo.webp";
import suspectIdle from "@/assets/art/suspect-circle-idle.webp";
import suspectShocked from "@/assets/art/suspect-circle-shocked.webp";
import { cx } from "@/lib/cx";

const CAMS = [
  { id: "cam1", label: "CAM 1 · LAB 4", status: "MOTION 9:14 PM", detail: "Cabinet B latch opened. Overhead strip light flickers." },
  { id: "cam2", label: "CAM 2 · LOBBY", status: "CLEAR", detail: "Reception desk empty. Rain streaking glass doors." },
  { id: "cam3", label: "CAM 3 · STAIRS", status: "BOOT PRINT", detail: "Single wet tread on step 4 moving down to ground floor." },
  { id: "cam4", label: "CAM 4 · GATE", status: "ENCRYPTED", detail: "Barrier plate reader locked — requires 2-digit van number." },
] as const;

const TIMELINE = [
  { time: "8:30 PM", room: "DELIVERY BAY", alert: false, note: "Ollie arrives with lab crates. Logged in cleanly." },
  { time: "8:50 PM", room: "MAIN LOBBY", alert: false, note: "Ollie signs out at reception and claims he drove home." },
  { time: "9:17 PM", room: "NORTH GATE (!!)", alert: true, note: "CONTRADICTION: Van #12 badge scans back through North Gate!" },
  { time: "11:00 PM", room: "LAB 4 CORRIDOR", alert: true, note: "Cabinet B alarm silenced for 90 seconds during rainstorm." },
  { time: "12:40 AM", room: "LOBBY ALIBI", alert: false, note: "Your squad arrives. Ollie insists he never came back." },
] as const;

export function PlayableWorkbench({ play }: { play: { href: string; label: string } }) {
  // Shared live clue chain state across all 4 bespoke instruments
  const [clueVan, setClueVan] = useState(false);
  const [clueGate, setClueGate] = useState(false);
  const [cluePhoto, setCluePhoto] = useState(false);

  // Sam state
  const [stress, setStress] = useState(24);
  const [samNote, setSamNote] = useState("Tap a highlighted word in Ollie's alibi to press him.");

  // Jo state
  const [camId, setCamId] = useState<(typeof CAMS)[number]["id"]>("cam4");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);

  // Mei state
  const [zoom, setZoom] = useState(1.2);
  const [filterMode, setFilterMode] = useState<"normal" | "uv" | "night">("normal");
  const [flashing, setFlashing] = useState(false);

  // Ali state
  const [timeIdx, setTimeIdx] = useState(1);

  // Confrontation state
  const [objected, setObjected] = useState(false);

  const clueCount = Number(clueVan) + Number(clueGate) + Number(cluePhoto);
  const activeCam = CAMS.find((c) => c.id === camId) ?? CAMS[3];
  const activeStop = TIMELINE[timeIdx] ?? TIMELINE[0];

  const handleWordTap = (word: "time" | "van" | "home") => {
    if (word === "van") {
      setClueVan(true);
      setStress(94);
      setSamNote("GOT HIM! Ollie slipped up: Van #12. Pass '12' to Jo's keypad →");
    } else if (word === "time") {
      setStress((s) => Math.max(s, 48));
      setSamNote("8:50 PM checks out on the lobby clipboard. Tap 'van #12' to push harder!");
    } else {
      setStress((s) => Math.max(s, 62));
      setSamNote("He's sweating on 'straight home', but we need a vehicle ID. Tap 'van #12'!");
    }
  };

  const pressKey = (k: string) => {
    setPinError(false);
    if (k === "CLR") {
      setPin("");
      return;
    }
    if (k === "OK") {
      if (pin === "12") {
        setClueGate(true);
        setCamId("cam4");
      } else {
        setPinError(true);
        setPin("");
      }
      return;
    }
    const next = (pin + k).slice(0, 2);
    setPin(next);
    if (next === "12") {
      setClueGate(true);
      setCamId("cam4");
    }
  };

  const snapShutter = () => {
    setFlashing(true);
    setCluePhoto(true);
    setTimeout(() => setFlashing(false), 450);
  };

  return (
    <section id="workbench" className="bg-ink pb-3 text-ink">
      <div className="mx-auto max-w-[1440px] space-y-3 px-3">

        {/* TOP LIVE STORY HEADER BAR (Cream · Full Width) */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border-[4px] border-ink bg-cream px-5 py-4 shadow-[0_6px_0_#12152B]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border-2 border-ink bg-ink px-2.5 py-0.5 font-mono text-xs font-black text-mustard uppercase">
                PLAYABLE MINI-NIGHT · 4 REAL INSTRUMENTS
              </span>
              <span className="font-mono text-xs font-black text-coral-dk">
                NO SPOILERS (PRACTICE CASE)
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-3xl leading-none text-ink uppercase sm:text-4xl">
              Try All 4 Detective Screens Right Here
            </h2>
          </div>

          {/* Live Clue Chain Inventory Strip */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border-[3px] border-ink bg-white p-2.5 shadow-[0_4px_0_#1B1F3B]">
            <span className="px-1.5 font-mono text-xs font-black text-ink/60 uppercase">
              CLUE CHAIN ({clueCount}/3):
            </span>
            <span
              className={cx(
                "rounded-full border-2 border-ink px-3 py-1 font-mono text-xs font-black transition",
                clueVan ? "bg-lilac text-ink" : "border-dashed bg-cream text-ink/45",
              )}
            >
              {clueVan ? "✓ VAN #12" : "1. ? VAN #"}
            </span>
            <span className="font-black text-ink/35">→</span>
            <span
              className={cx(
                "rounded-full border-2 border-ink px-3 py-1 font-mono text-xs font-black transition",
                clueGate ? "bg-teal text-ink" : "border-dashed bg-cream text-ink/45",
              )}
            >
              {clueGate ? "✓ 9:17 SWIPE" : "2. ? GATE CAM"}
            </span>
            <span className="font-black text-ink/35">→</span>
            <span
              className={cx(
                "rounded-full border-2 border-ink px-3 py-1 font-mono text-xs font-black transition",
                cluePhoto ? "bg-coral text-cream" : "border-dashed bg-cream text-ink/45",
              )}
            >
              {cluePhoto ? "✓ TIRE TRACKS" : "3. ? PHOTO"}
            </span>
          </div>
        </div>

        {/* 4 BESPOKE DETECTIVE INSTRUMENTS (2x2 Tight Wall-to-Wall Grid) */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">

          {/* INSTRUMENT 1: SAM'S INTERROGATION CONSOLE + WORD-TAP (Lilac · 6 cols) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-lilac p-5 shadow-[0_6px_0_#12152B] lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-12 overflow-hidden rounded-2xl border-[3px] border-ink bg-cream shadow-[0_3px_0_#1B1F3B]">
                    <Image src={samArt} alt="Sam" sizes="48px" className="h-full w-full object-contain pt-0.5" />
                  </div>
                  <div>
                    <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-black text-lilac uppercase">
                      SCREEN 01 · INTERVIEWER · WORD-TAP
                    </span>
                    <h3 className="font-display text-2xl leading-tight text-ink">Sam&apos;s Interrogation Tape</h3>
                  </div>
                </div>

                {/* Live Stress Meter */}
                <div className="w-36 rounded-xl border-2 border-ink bg-night p-2 text-right">
                  <div className="flex justify-between font-mono text-[10px] font-black text-moon">
                    <span>STRESS</span>
                    <span>{stress}%</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-dusk">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${stress}%`,
                        backgroundColor: stress > 80 ? "#EF5B5B" : stress > 45 ? "#F2B33D" : "#3FB8AF",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Suspect Transcript with Real Clickable Words */}
              <div className="relative mt-4 flex flex-col gap-3 rounded-2xl border-[3px] border-ink bg-cream p-4 sm:flex-row sm:items-start">
                <div className="flex shrink-0 items-center gap-3 sm:flex-col">
                  <div
                    className={cx(
                      "size-16 overflow-hidden rounded-2xl border-[3px] border-ink transition",
                      clueVan ? "bg-coral/25" : "bg-moon",
                    )}
                  >
                    <Image
                      src={clueVan ? suspectShocked : suspectIdle}
                      alt="Ollie"
                      sizes="64px"
                      className="h-full w-full object-contain pt-1"
                    />
                  </div>
                  <span
                    className={cx(
                      "rounded-md border-2 border-ink px-2 py-0.5 font-mono text-[10px] font-black uppercase",
                      clueVan ? "bg-coral text-cream" : "bg-white text-ink",
                    )}
                  >
                    {clueVan ? "RATTLED!" : "CALM"}
                  </span>
                </div>

                <div className="flex-1">
                  <div className="font-mono text-[10px] font-black tracking-wider text-coral-dk uppercase">
                    OLLIE (DELIVERY DRIVER) · TAP A HIGHLIGHTED WORD:
                  </div>
                  <p className="mt-1.5 text-base leading-relaxed font-extrabold text-ink">
                    &ldquo;I dropped the crate at{" "}
                    <button
                      type="button"
                      onClick={() => handleWordTap("time")}
                      className="cursor-pointer rounded-lg border-2 border-ink bg-moon px-1.5 py-0.5 font-black transition hover:bg-mustard"
                    >
                      8:50 PM
                    </button>
                    , locked up{" "}
                    <button
                      type="button"
                      onClick={() => handleWordTap("van")}
                      className={cx(
                        "cursor-pointer rounded-lg border-2 border-ink px-1.5 py-0.5 font-black transition",
                        clueVan ? "bg-coral text-cream" : "bg-moon hover:bg-coral hover:text-cream",
                      )}
                    >
                      van #12
                    </button>
                    , and drove{" "}
                    <button
                      type="button"
                      onClick={() => handleWordTap("home")}
                      className="cursor-pointer rounded-lg border-2 border-ink bg-moon px-1.5 py-0.5 font-black transition hover:bg-mustard"
                    >
                      straight home
                    </button>
                    !&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* Tape Deck Status Bar */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border-2 border-ink bg-night px-3.5 py-2.5 font-mono text-xs font-bold text-cream">
              <span>{samNote}</span>
              <span className="shrink-0 text-mustard">{clueVan ? "CLUE SENT" : "00:14"}</span>
            </div>
          </div>

          {/* INSTRUMENT 2: JO'S 4-CAM CCTV + WORKING KEYPAD (Teal · 6 cols) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-teal p-5 shadow-[0_6px_0_#12152B] lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-12 overflow-hidden rounded-2xl border-[3px] border-ink bg-cream shadow-[0_3px_0_#1B1F3B]">
                    <Image src={joArt} alt="Jo" sizes="48px" className="h-full w-full object-contain pt-0.5" />
                  </div>
                  <div>
                    <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-black text-teal uppercase">
                      SCREEN 02 · TECH · CCTV &amp; KEYPAD
                    </span>
                    <h3 className="font-display text-2xl leading-tight text-ink">Jo&apos;s Security Terminal</h3>
                  </div>
                </div>

                {/* 4-Channel Switcher */}
                <div className="flex flex-wrap gap-1">
                  {CAMS.map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCamId(c.id)}
                      className={cx(
                        "cursor-pointer rounded-lg border-2 border-ink px-2 py-1 font-mono text-[10px] font-black transition",
                        camId === c.id ? "bg-mustard text-ink" : "bg-night text-teal hover:bg-dusk",
                      )}
                    >
                      C{idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-12 gap-3">
                {/* Scanline CRT Monitor */}
                <div className="col-span-12 flex min-h-[168px] flex-col justify-between rounded-2xl border-[3px] border-ink bg-night p-3.5 font-mono text-xs text-teal sm:col-span-7">
                  <div className="flex items-center justify-between text-[10px] font-black">
                    <span>{activeCam.label}</span>
                    <span className={clueGate && camId === "cam4" ? "text-teal" : "text-coral"}>
                      ● {clueGate && camId === "cam4" ? "DECRYPTED" : activeCam.status}
                    </span>
                  </div>

                  {camId === "cam4" ? (
                    clueGate ? (
                      <div className="my-2 rounded-xl border border-teal/50 bg-teal/15 p-2.5 text-cream">
                        <div className="font-black text-mustard">ALERT · 9:17 PM</div>
                        <div className="mt-0.5 font-bold">VAN #12 BADGE SCANNED AT NORTH GATE!</div>
                      </div>
                    ) : (
                      <div className="my-2">
                        <div className="text-cream/85">ENTER 2-DIGIT VAN CODE:</div>
                        <div className="mt-1 flex items-center gap-3">
                          <span className="text-2xl font-black tracking-[0.3em] text-mustard">
                            {(pin + "__").slice(0, 2).split("").join(" ")}
                          </span>
                          {pinError && <span className="text-[11px] font-black text-coral">TRY 12!</span>}
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="my-2 rounded-xl border border-cream/15 bg-dusk/60 p-2.5 text-cream">
                      {activeCam.detail}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-cream/55">
                    <span>{clueVan ? "FROM SAM: VAN #12" : "HINT: PRESS OLLIE ON SCREEN 01"}</span>
                    {!clueGate && (
                      <button
                        type="button"
                        onClick={() => pressKey("12")}
                        className="cursor-pointer underline text-mustard"
                      >
                        Auto-fill 12
                      </button>
                    )}
                  </div>
                </div>

                {/* Working Numeric Keypad */}
                <div className="col-span-12 grid grid-cols-3 gap-1.5 rounded-2xl border-[3px] border-ink bg-ink p-2.5 sm:col-span-5">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLR", "0", "OK"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => pressKey(k)}
                      className={cx(
                        "cursor-pointer rounded-lg border-2 border-ink py-2 font-display text-xs transition active:translate-y-0.5",
                        k === "CLR"
                          ? "bg-coral text-cream"
                          : k === "OK"
                            ? "bg-mustard text-ink"
                            : "bg-cream text-ink hover:bg-moon",
                      )}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* INSTRUMENT 3: MEI'S CAMERA VIEWFINDER & FILTER DARKROOM (Coral · 6 cols) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-coral p-5 text-cream shadow-[0_6px_0_#12152B] lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-12 overflow-hidden rounded-2xl border-[3px] border-ink bg-cream shadow-[0_3px_0_#1B1F3B]">
                    <Image src={meiArt} alt="Mei" sizes="48px" className="h-full w-full object-contain pt-0.5" />
                  </div>
                  <div>
                    <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-black text-coral uppercase">
                      SCREEN 03 · PHOTOGRAPHER · LENS &amp; UV
                    </span>
                    <h3 className="font-display text-2xl leading-tight text-cream">Mei&apos;s Evidence Camera</h3>
                  </div>
                </div>

                {/* Filter Mode Switcher */}
                <div className="flex gap-1">
                  {(["normal", "uv", "night"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFilterMode(m)}
                      className={cx(
                        "cursor-pointer rounded-lg border-2 border-ink px-2.5 py-1 font-mono text-[10px] font-black uppercase transition",
                        filterMode === m ? "bg-mustard text-ink" : "bg-night text-cream/80",
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pure-UI Optical Viewfinder Stage (No giant painting — pure interactive evidence scanner!) */}
              <div
                className={cx(
                  "relative mt-4 flex h-44 flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-ink p-4 transition-colors",
                  filterMode === "uv" ? "bg-[#23144D]" : filterMode === "night" ? "bg-[#0B2924]" : "bg-night",
                )}
              >
                {/* Reticle corners */}
                <div className="pointer-events-none absolute inset-3 rounded-lg border-2 border-dashed border-cream/30" />

                <div className="relative z-10 flex items-center justify-between font-mono text-[10px] font-black">
                  <span className="text-mustard">ISO 1600 · {zoom.toFixed(1)}×</span>
                  <span className="text-teal">● FOCUS LOCKED: NORTH GATE</span>
                </div>

                {/* Zoomable Vector Evidence Target */}
                <div
                  className="relative z-10 mx-auto my-auto flex flex-col items-center justify-center rounded-2xl border-2 border-mustard/80 bg-ink/80 px-5 py-3 text-center transition-transform duration-150"
                  style={{ transform: `scale(${Math.min(zoom, 1.5)})` }}
                >
                  <span className="font-mono text-[10px] font-black tracking-widest text-teal uppercase">
                    {filterMode === "uv" ? "UV TRACE DETECTED!" : "GROUND SCAN · BARRIER ARM"}
                  </span>
                  <span className="mt-0.5 font-display text-base text-moon">
                    {zoom >= 1.8 || cluePhoto ? "FRESH TIRE TREAD · VAN #12" : "Zoom in or Snap Flash →"}
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-between font-mono text-[10px]">
                  <span className="text-cream/70">MODE: {filterMode.toUpperCase()}</span>
                  {cluePhoto && (
                    <span className="rounded bg-mustard px-2 py-0.5 font-black text-ink">
                      ✓ PINNED TO WALL
                    </span>
                  )}
                </div>

                {flashing && <div className="pointer-events-none absolute inset-0 z-20 bg-white/90" />}
              </div>
            </div>

            {/* Camera Controls Bar */}
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-ink bg-night p-2.5">
              <label className="flex flex-1 items-center gap-2 font-mono text-xs font-black text-moon">
                ZOOM
                <input
                  type="range"
                  min={1}
                  max={2.6}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-mustard"
                />
              </label>
              <button
                type="button"
                onClick={snapShutter}
                className="cursor-pointer rounded-xl border-2 border-ink bg-mustard px-4 py-2 font-display text-xs text-ink shadow-[0_3px_0_#D3922A] transition hover:-translate-y-0.5"
              >
                ⚡ SNAP FLASH
              </button>
            </div>
          </div>

          {/* INSTRUMENT 4: ALI'S RED-STRING PINBOARD + MIDNIGHT REWIND (Mustard · 6 cols) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-mustard p-5 text-ink shadow-[0_6px_0_#12152B] lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-12 overflow-hidden rounded-2xl border-[3px] border-ink bg-cream shadow-[0_3px_0_#1B1F3B]">
                    <Image src={aliArt} alt="Ali" sizes="48px" className="h-full w-full object-contain pt-0.5" />
                  </div>
                  <div>
                    <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-black text-mustard uppercase">
                      SCREEN 04 · ARCHIVIST · WALL &amp; REWIND
                    </span>
                    <h3 className="font-display text-2xl leading-tight text-ink">Ali&apos;s Red-String Board</h3>
                  </div>
                </div>

                <span className="rounded-xl border-2 border-ink bg-night px-3 py-1 font-mono text-xs font-black text-moon">
                  {activeStop.time}
                </span>
              </div>

              {/* SVG Red-String Evidence Wall */}
              <div className="relative mt-4 h-44 overflow-hidden rounded-2xl border-[3px] border-ink bg-dusk p-3 text-cream">
                <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 176" preserveAspectRatio="none">
                  <line
                    x1="80"
                    y1="45"
                    x2="200"
                    y2="115"
                    stroke="#EF5B5B"
                    strokeWidth="3.5"
                    strokeDasharray="6 4"
                    opacity={clueVan && clueGate ? 1 : 0.25}
                  />
                  <line
                    x1="200"
                    y1="115"
                    x2="320"
                    y2="45"
                    stroke="#EF5B5B"
                    strokeWidth="3.5"
                    strokeDasharray="6 4"
                    opacity={clueGate && cluePhoto ? 1 : 0.25}
                  />
                </svg>

                {/* 3 Pinned Evidence Cards */}
                <div
                  className={cx(
                    "absolute top-3 left-3 w-28 rounded-xl border-2 border-ink bg-cream p-2 text-ink -rotate-2 transition",
                    clueVan ? "opacity-100 shadow-[0_3px_0_#1B1F3B]" : "opacity-45",
                  )}
                >
                  <div className="font-mono text-[9px] font-black text-lilac-dk">PIN #1 · SAM</div>
                  <div className="font-display text-xs">Van #12</div>
                </div>

                <div
                  className={cx(
                    "absolute bottom-11 left-1/2 w-32 -translate-x-1/2 rounded-xl border-2 border-ink bg-cream p-2 text-ink rotate-2 transition",
                    clueGate ? "opacity-100 shadow-[0_3px_0_#1B1F3B]" : "opacity-45",
                  )}
                >
                  <div className="font-mono text-[9px] font-black text-teal-dk">PIN #2 · JO</div>
                  <div className="font-display text-xs">9:17 Gate Cam</div>
                </div>

                <div
                  className={cx(
                    "absolute top-3 right-3 w-28 rounded-xl border-2 border-ink bg-cream p-2 text-ink rotate-2 transition",
                    cluePhoto ? "opacity-100 shadow-[0_3px_0_#1B1F3B]" : "opacity-45",
                  )}
                >
                  <div className="font-mono text-[9px] font-black text-coral-dk">PIN #3 · MEI</div>
                  <div className="font-display text-xs">Tire Tracks</div>
                </div>

                {/* Live Timeline Rewind Readout Bar */}
                <div
                  className={cx(
                    "absolute inset-x-3 bottom-2.5 flex items-center justify-between rounded-xl border-2 border-ink px-3 py-1.5 text-xs font-extrabold transition",
                    activeStop.alert ? "bg-coral text-cream" : "bg-night text-moon",
                  )}
                >
                  <span className="truncate">{activeStop.note}</span>
                  <span className="ml-2 shrink-0 rounded bg-ink px-1.5 py-0.5 font-mono text-[10px] text-mustard">
                    {activeStop.room}
                  </span>
                </div>
              </div>
            </div>

            {/* 5-Stop Rewind Scrubber */}
            <div className="mt-3 flex items-center gap-3 rounded-xl border-2 border-ink bg-night p-2.5 text-cream">
              <span className="font-mono text-[10px] font-black text-mustard">8:30 PM</span>
              <input
                type="range"
                min={0}
                max={TIMELINE.length - 1}
                step={1}
                value={timeIdx}
                onChange={(e) => setTimeIdx(parseInt(e.target.value, 10))}
                className="flex-1 accent-mustard"
              />
              <span className="font-mono text-[10px] font-black text-teal">12:40 AM</span>
            </div>
          </div>
        </div>

        {/* LIVE CONFRONTATION + MORNING CLUE SHOWDOWN BAR (Full Width) */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-4 rounded-[1.5rem] border-[4px] border-ink bg-dusk p-5 text-cream shadow-[0_6px_0_#12152B] sm:flex-row sm:items-center lg:col-span-7">
            <div>
              <span className="rounded-md bg-coral px-2 py-0.5 font-mono text-[10px] font-black text-cream uppercase">
                FINALE · LIVE CONFRONTATION
              </span>
              <h3 className="mt-2 font-display text-2xl leading-tight sm:text-3xl">
                {objected
                  ? "OBJECTION! OLLIE'S ALIBI SHATTERED!"
                  : clueCount === 3
                    ? "ALL 3 CLUES LINKED — SLAM OBJECTION!"
                    : `FOUND ${clueCount}/3 CLUES — OR SLAM OBJECTION NOW`}
              </h3>
              <div className="mt-2 flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold text-moon">SUSPECT CREDIBILITY:</span>
                <div className="h-3 w-36 overflow-hidden rounded-full border-2 border-ink bg-night">
                  <div
                    className="h-full bg-coral transition-all duration-500"
                    style={{ width: objected ? "0%" : `${Math.max(18, 100 - clueCount * 28)}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-black text-coral">
                  {objected ? "0%" : `${Math.max(18, 100 - clueCount * 28)}%`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setObjected(true)}
              className="shrink-0 cursor-pointer rounded-2xl border-[3px] border-ink bg-coral px-6 py-4 font-display text-lg text-cream shadow-[0_5px_0_#1B1F3B,inset_0_-4px_0_#C94545] transition hover:-translate-y-0.5"
            >
              {objected ? "✓ LIAR CAUGHT!" : "🔥 SLAM OBJECTION!"}
            </button>
          </div>

          {/* Live Morning Clue Newspaper Card (Cream · 5 cols) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-cream p-5 text-ink shadow-[0_6px_0_#12152B] lg:col-span-5">
            <div className="flex items-center justify-between border-b-2 border-ink pb-2 font-mono text-[10px] font-black uppercase">
              <span>THE MORNING CLUE</span>
              <span className="text-mustard-dk">{objected ? "★★★ 3/3 STARS" : "EDITION READY"}</span>
            </div>
            <p className="mt-2 font-display text-xl leading-tight">
              {objected
                ? "\"9:17 PM GATE LIE EXPOSED BY FOUR-PHONE SQUAD!\""
                : "Crack a real case with friends to print your team's front page."}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-lg border-2 border-ink bg-mustard px-2.5 py-1 font-mono text-[10px] font-black">
                TITLE: THE MIDNIGHT CLOSERS
              </span>
              <Link
                href={play.href}
                className="rounded-xl border-2 border-ink bg-ink px-4 py-2 font-display text-xs text-mustard transition hover:bg-dusk"
              >
                PLAY CASE 001 FREE →
              </Link>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
