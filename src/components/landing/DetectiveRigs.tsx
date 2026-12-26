"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";

export type RigRole = "sam" | "jo" | "mei" | "ali";

const REACT_LINES: Record<RigRole, string> = {
  sam: "Aha! Slip-up!",
  jo: "Hacked in!",
  mei: "Snap! Got it!",
  ali: "Time rewound!",
};

const ALT_TEXT: Record<RigRole, string> = {
  sam: "Sam, Interviewer",
  jo: "Jo, Tech",
  mei: "Mei, Photographer",
  ali: "Ali, Archivist",
};

/**
 * Renders the Python Skia-generated 32-frame animated WebP detective sprites
 * from public/landing/detectives/<role>.webp (exact house art from art/world/detectives.py,
 * with real blinking eyes, darting pupils, expressive brows, talking mouths, breathing ground
 * shadows, and animated role props). Uses native <img> so all animation frames play smoothly.
 */
export function DetectiveRig({
  role,
  size = "md",
  interactive = true,
  className,
}: {
  role: RigRole;
  size?: "sm" | "md" | "lg" | "xl";
  active?: boolean;
  interactive?: boolean;
  className?: string;
}) {
  const [popping, setPopping] = useState(false);

  const dim =
    size === "xl"
      ? "w-36 h-44 sm:w-40 sm:h-48"
      : size === "lg"
        ? "w-28 h-36 sm:w-32 sm:h-40"
        : size === "sm"
          ? "w-20 h-26"
          : "w-24 h-32";

  const triggerReaction = () => {
    if (!interactive) return;
    setPopping(true);
    setTimeout(() => setPopping(false), 1100);
  };

  return (
    <div
      onClick={triggerReaction}
      className={cx(
        "relative inline-flex select-none flex-col items-center justify-end",
        interactive && "cursor-pointer",
        dim,
        className,
      )}
    >
      {popping && (
        <span className="pointer-events-none absolute -top-5 z-30 animate-bounce whitespace-nowrap rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-[11px] font-black text-ink shadow-[0_3px_0_#1B1F3B]">
          {REACT_LINES[role]}
        </span>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/landing/detectives/${role}.webp`}
        alt={ALT_TEXT[role]}
        width={320}
        height={448}
        className={cx(
          "h-full w-full object-contain transition-transform duration-200",
          popping ? "-translate-y-3 scale-110" : interactive && "hover:-translate-y-1 hover:scale-105",
        )}
      />
    </div>
  );
}
