"use client";

import { useEffect, useState } from "react";

type CaseMeta = { code: string; title: string; building: string; time: string };

const META: Record<string, CaseMeta> = {
  "case-001": { code: "CASE 001", title: "The Last Message", building: "HALDEN INNOVATION BUILDING", time: "12:40 AM" },
  "case-002": { code: "CASE 002", title: "Dead Air", building: "KNHT 99.1 FM", time: "12:15 AM" },
  "case-003": { code: "CASE 003", title: "The Last Course", building: "MAISON LUNE", time: "9:45 PM" },
  "case-004": { code: "CASE 004", title: "Snowed In", building: "PINECREST LODGE", time: "12:20 AM" },
};

const RING_R = 78;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Option B — Cinema Velvet & Film Countdown loading screen.
 * Shared by QuickStart, WorldStart, and WorldHud while a building loads.
 */
export function WorldLoading({
  caseId,
  code,
  title,
  subtitle = "Setting up the building and dimming the house lights…",
  building,
  time,
  progress = null,
}: {
  caseId?: string;
  code?: string;
  title?: string;
  subtitle?: string;
  building?: string;
  time?: string;
  /** 0..1 live loader progress, or null for a gentle indeterminate countdown sweep while opening a room. */
  progress?: number | null;
}) {
  const meta = (caseId && META[caseId]) || null;
  const shownCode = (code ?? meta?.code ?? "NOW PLAYING").toUpperCase();
  const shownTitle = title ?? meta?.title ?? "Opening Case";
  const shownBuilding = (building ?? meta?.building ?? "CASE BUILDING").toUpperCase();
  const shownTime = time ?? meta?.time ?? "TONIGHT";

  // Smooth simulated progress when no loader fraction is available yet (e.g. room creation).
  const [pulse, setPulse] = useState(0.18);
  useEffect(() => {
    if (progress !== null) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPulse(0.65);
      return;
    }
    const start = Date.now();
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      setPulse(Math.min(0.88, 0.14 + 0.74 * (1 - Math.exp(-elapsed / 1.8))));
    }, 80);
    return () => window.clearInterval(id);
  }, [progress]);

  const ratio = Math.max(0, Math.min(1, progress === null ? pulse : progress));
  const pct = Math.round(ratio * 100);
  const dashOffset = RING_C * (1 - ratio);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${shownTitle}, ${pct}%`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5 py-8 text-center select-none"
      style={{
        background:
          "radial-gradient(ellipse 85% 65% at 50% 42%, #3b1626 0%, #1b0b14 55%, #0e060b 100%)",
      }}
    >
      {/* Subtle velvet side drapes */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28"
        style={{
          background:
            "repeating-linear-gradient(90deg, rgba(11,4,9,0.52) 0 18px, rgba(59,22,38,0.12) 18px 36px)",
          maskImage: "linear-gradient(90deg, black, transparent)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28"
        style={{
          background:
            "repeating-linear-gradient(-90deg, rgba(11,4,9,0.52) 0 18px, rgba(59,22,38,0.12) 18px 36px)",
          maskImage: "linear-gradient(-90deg, black, transparent)",
        }}
      />

      {/* Art-deco double gold border */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-3 sm:inset-5"
        style={{ border: "2px solid rgba(229,188,102,0.78)" }}
      >
        <div
          className="absolute inset-2"
          style={{ border: "1px solid rgba(229,188,102,0.45)" }}
        />
        <span className="absolute -top-1.5 -left-1.5 size-3 rounded-full bg-[#e5bc66]" />
        <span className="absolute -top-1.5 -right-1.5 size-3 rounded-full bg-[#e5bc66]" />
        <span className="absolute -bottom-1.5 -left-1.5 size-3 rounded-full bg-[#e5bc66]" />
        <span className="absolute -bottom-1.5 -right-1.5 size-3 rounded-full bg-[#e5bc66]" />
      </div>

      {/* Main marquee stack */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
        <p className="text-xs font-extrabold tracking-[0.28em] text-[#e5bc66]/90 uppercase sm:text-sm">
          Now Showing · {shownCode}
        </p>

        {/* 35mm film-leader countdown dial */}
        <div className="relative mt-6 grid size-44 place-items-center sm:mt-8 sm:size-52">
          <svg viewBox="0 0 200 200" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <circle cx="100" cy="100" r="96" fill="rgba(229,188,102,0.08)" />
            <circle cx="100" cy="100" r="88" fill="#190c13" fillOpacity="0.92" stroke="rgba(229,188,102,0.72)" strokeWidth="2" />
            <circle cx="100" cy="100" r="68" fill="none" stroke="rgba(229,188,102,0.36)" strokeWidth="1.2" />
            <line x1="2" y1="100" x2="198" y2="100" stroke="rgba(229,188,102,0.28)" strokeWidth="1" />
            <line x1="100" y1="2" x2="100" y2="198" stroke="rgba(229,188,102,0.28)" strokeWidth="1" />
            <circle
              cx="100"
              cy="100"
              r={RING_R}
              fill="none"
              stroke="#f4ca6c"
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 100 100)"
              className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
            />
          </svg>
          <div className="relative flex items-start justify-center pl-2">
            <span className="font-display text-6xl leading-none text-[#fff1d4] tabular-nums sm:text-7xl">
              {pct}
            </span>
            <span className="mt-1 ml-0.5 font-display text-xl leading-none text-[#e5bc66]">%</span>
          </div>
        </div>

        {/* Italic serif case title */}
        <h1
          className="mt-6 text-4xl leading-tight text-[#fff2dc] sm:mt-8 sm:text-6xl"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: "italic" }}
        >
          {shownTitle}
        </h1>
        <p className="mt-2 max-w-md text-sm font-semibold text-[#e5bc66]/80 sm:text-base">
          {subtitle}
        </p>

        {/* Perforated cream ticket stub */}
        <div className="relative mt-7 flex w-full max-w-[30rem] items-stretch overflow-hidden rounded-xl border-2 border-[#e5bc66] bg-[#f5ead0] text-[#3b1626] shadow-[0_14px_40px_rgba(0,0,0,0.45)] sm:mt-9">
          {/* Semicircular notches */}
          <span
            aria-hidden
            className="absolute top-1/2 -left-2.5 size-5 -translate-y-1/2 rounded-full bg-[#160b12]"
          />
          <span
            aria-hidden
            className="absolute top-1/2 -right-2.5 size-5 -translate-y-1/2 rounded-full bg-[#160b12]"
          />
          <div className="flex w-20 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-[#8a6e45]/70 px-2 py-3 sm:w-24">
            <span className="text-[0.65rem] font-extrabold tracking-[0.18em] text-[#6e4e2e] uppercase">
              Admit
            </span>
            <span className="font-display text-xl leading-none text-[#3b1626]">ONE</span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 px-4 py-3 sm:px-5">
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#d8c7a2]">
              <div
                className="h-full rounded-full bg-[#9a2338] transition-[width] duration-150 ease-out motion-reduce:transition-none"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="truncate text-[0.65rem] font-extrabold tracking-[0.14em] text-[#5e4430] uppercase sm:text-xs">
              {shownBuilding} · {shownTime}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
