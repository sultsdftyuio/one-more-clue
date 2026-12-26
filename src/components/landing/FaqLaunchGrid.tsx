"use client";

import Link from "next/link";
import { useState } from "react";
import { ShareButton } from "@/components/ui/ShareButton";
import { faq } from "@/data/faq";
import { cx } from "@/lib/cx";

const ACCENTS = ["#F2B33D", "#3FB8AF", "#EF5B5B", "#9B87F5", "#FFE6A7", "#3FB8AF"];

export function FaqLaunchGrid({ play }: { play: { href: string; label: string } }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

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
    <section id="questions" className="bg-ink pb-3 text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-[1440px] space-y-3 px-3">
        {/* Tight 2-Column Colorful FAQ UI Grid */}
        <div className="rounded-[1.5rem] border-[4px] border-ink bg-cream p-5 shadow-[0_6px_0_#12152B]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-black text-mustard uppercase">
                QUICK BRIEFING
              </span>
              <h2 className="mt-1 font-display text-3xl leading-none uppercase">Good Questions</h2>
            </div>
            <span className="rounded-xl border-2 border-ink bg-moon px-3 py-1 font-mono text-xs font-black">
              2–4 PLAYERS · ZERO APP
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {faq.map((item, idx) => {
              const open = openIdx === idx;
              const chipColor = ACCENTS[idx % ACCENTS.length];
              return (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className={cx(
                    "cursor-pointer rounded-2xl border-[3px] border-ink p-4 text-left transition",
                    open ? "bg-white shadow-[0_4px_0_#1B1F3B]" : "bg-cream-dk/55 hover:bg-white",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="grid size-7 shrink-0 place-items-center rounded-lg border-2 border-ink font-mono text-xs font-black text-ink"
                        style={{ backgroundColor: chipColor }}
                      >
                        0{idx + 1}
                      </span>
                      <span className="font-display text-base leading-snug text-ink sm:text-lg">{item.q}</span>
                    </div>
                    <span className="font-display text-xl text-ink">{open ? "−" : "+"}</span>
                  </div>
                  {open && (
                    <p className="mt-2.5 pl-9 text-sm leading-relaxed font-bold text-ink/80">{item.a}</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Final Wall-to-Wall Squad Launch Bar */}
        <div className="flex flex-col items-center justify-between gap-5 rounded-[1.5rem] border-[4px] border-ink bg-mustard p-6 text-center shadow-[0_6px_0_#12152B] md:flex-row md:text-left">
          <div>
            <span className="rounded-md bg-ink px-2.5 py-0.5 font-mono text-[11px] font-black text-mustard uppercase">
              READY WHEN YOUR GROUP IS
            </span>
            <h2 className="mt-2 font-display text-3xl leading-none text-ink uppercase sm:text-5xl">
              Gather Your Squad. Catch the Liar.
            </h2>
            <p className="mt-1.5 text-base font-extrabold text-ink/80">
              One invite link. Four different detective screens. Case 001 is completely free.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href={play.href}
              className="inline-flex min-h-[54px] items-center rounded-2xl border-[3px] border-ink bg-coral px-7 py-3 font-display text-lg text-cream shadow-[0_5px_0_#1B1F3B,inset_0_-4px_0_#C94545] transition hover:-translate-y-0.5"
            >
              {play.label} →
            </Link>
            <ShareButton message="Need detectives for a mystery night. You in?" />
          </div>
        </div>
      </div>
    </section>
  );
}
