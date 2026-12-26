"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import samArt from "@/assets/art/detectives/sam.webp";
import meiArt from "@/assets/art/detectives/mei.webp";
import aliArt from "@/assets/art/detectives/ali.webp";
import joArt from "@/assets/art/detectives/jo.webp";
import { cx } from "@/lib/cx";

const ROOMS = [
  { id: "lab4", label: "Lab 4", floor: "2F", agent: "MEI", color: "#EF5B5B", note: "Cabinet B forced open. Mei is flashing the bench for prints." },
  { id: "office", label: "Director Office", floor: "2F", agent: null, color: "#FFE6A7", note: "Investor demo notes scattered. Half-empty espresso cup still warm." },
  { id: "roof", label: "Skylight", floor: "2F", agent: null, color: "#9AD8F5", note: "Rain drumming hard. Latch locked from the inside." },
  { id: "security", label: "Security", floor: "1F", agent: "JO", color: "#3FB8AF", note: "6 CCTV monitors live. Jo is decrypting the 9:17 PM badge log." },
  { id: "lobby", label: "Main Lobby", floor: "1F", agent: "SAM", color: "#9B87F5", note: "Sam is pressing a suspect whose timeline doesn't add up." },
  { id: "stairs", label: "Stairwell", floor: "1F", agent: null, color: "#EBD9B8", note: "Wet boot tread spotted on step 4 leading toward Lab 4." },
  { id: "gate", label: "North Gate", floor: "EXT", agent: "ALI", color: "#F2B33D", note: "Ali pinned the barrier plate-cam timestamp to the Evidence Wall." },
] as const;

const VOICE_LINES = [
  { who: "Sam", role: "Interviewer", color: "#9B87F5", img: samArt, text: "\"He swears he left at 8:50 — Jo, check North Gate!\"" },
  { who: "Jo", role: "Tech", color: "#3FB8AF", img: joArt, text: "\"Got a hit! Keycard #12 swiped at 9:17 PM!\"" },
  { who: "Mei", role: "Photographer", color: "#EF5B5B", img: meiArt, text: "\"Zooming in now — fresh tire tracks by the barrier.\"" },
  { who: "Ali", role: "Archivist", color: "#F2B33D", img: aliArt, text: "\"Pinned all three! Rewind proves he lied. Ready to vote?\"" },
] as const;

const INITIAL_FEED = [
  { time: "12:41", who: "JO", color: "#3FB8AF", msg: "Decrypted North Gate badge log (9:17 PM)" },
  { time: "12:40", who: "SAM", color: "#9B87F5", msg: "Pressed suspect — Van #12 slip-up!" },
  { time: "12:39", who: "MEI", color: "#EF5B5B", msg: "Flashed Lab 4 Cabinet B — prints found" },
];

export function HeroCommandGrid({ play }: { play: { href: string; label: string } }) {
  const router = useRouter();
  const [filmOpen, setFilmOpen] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [fourthJoined, setFourthJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [activeRoomId, setActiveRoomId] = useState<(typeof ROOMS)[number]["id"]>("security");
  const [voted, setVoted] = useState(false);
  const [ticks, setTicks] = useState(42);
  const [feed, setFeed] = useState(INITIAL_FEED);

  useEffect(() => {
    const id = setInterval(() => {
      setTicks((t) => (t + 1) % 60);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (muted) return;
    const id = setInterval(() => {
      setVoiceIdx((i) => (i + 1) % VOICE_LINES.length);
    }, 3600);
    return () => clearInterval(id);
  }, [muted]);

  const activeRoom = ROOMS.find((r) => r.id === activeRoomId) ?? ROOMS[0];
  const voice = VOICE_LINES[voiceIdx];

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (cleaned.length >= 3) {
      router.push(`/r/${cleaned}`);
    } else {
      router.push("/host#join");
    }
  };

  const pingTeam = () => {
    setFeed((prev) => [
      {
        time: `12:${42 + (prev.length % 9)}`,
        who: "YOU",
        color: "#F2B33D",
        msg: `Pinged ${activeRoom.label} — "Everyone look here!"`,
      },
      ...prev.slice(0, 3),
    ]);
  };

  return (
    <section className="relative bg-ink pt-[72px] pb-3 text-ink">
      {/* Edge-to-edge Live Dispatch Ticker */}
      <div className="overflow-hidden border-y-[3px] border-ink bg-mustard py-2 text-ink">
        <div className="flex w-max animate-[marquee_28s_linear_infinite] items-center gap-6 px-4 font-mono text-xs font-black tracking-wider uppercase">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-ink px-2 py-0.5 text-mustard">
                ● LIVE DISPATCH
              </span>
              <span>CASE 001: HALDEN LAB — FREE TO PLAY</span>
              <span className="text-coral-dk">★</span>
              <span>2–4 FRIENDS · NO DOWNLOAD · BROWSER CO-OP</span>
              <span className="text-coral-dk">★</span>
              <span>4 ASYMMETRIC TOOLS: INTERVIEWER · TECH · PHOTOGRAPHER · ARCHIVIST</span>
              <span className="text-coral-dk">★</span>
              <span>SAME ROOM OR BUILT-IN VOICE CHAT</span>
              <span className="text-coral-dk">★</span>
            </div>
          ))}
        </div>
      </div>

      {/* Wall-to-Wall 12-Column Asymmetric Command HUD (Zero Empty Background!) */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3 p-3 md:grid-cols-12">

        {/* TILE 1: HERO CORE (Cream · 7 cols) */}
        <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-cream p-5 shadow-[0_6px_0_#12152B] sm:p-7 md:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border-2 border-ink bg-coral px-2.5 py-0.5 font-mono text-xs font-black text-cream uppercase">
                CO-OP MYSTERY GAME
              </span>
              <span className="rounded-lg border-2 border-ink bg-teal px-2.5 py-0.5 font-mono text-xs font-black text-ink uppercase">
                2–4 PHONES
              </span>
              <span className="rounded-lg border-2 border-ink bg-lilac px-2.5 py-0.5 font-mono text-xs font-black text-ink uppercase">
                CASE 001 FREE
              </span>
            </div>

            <h1 className="mt-4 font-display text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[0.92] tracking-tight text-ink uppercase">
              Four Friends.{" "}
              <span className="inline-block rounded-xl border-[3px] border-ink bg-mustard px-2.5 py-0.5 text-ink">
                Four Screens.
              </span>{" "}
              One{" "}
              <span className="inline-block rounded-xl border-[3px] border-ink bg-coral px-2.5 py-0.5 text-cream">
                Liar.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-snug font-extrabold text-ink/80 sm:text-lg">
              Every player gets a different detective tool on their own phone. Crack alibis, hack gate logs, flash photos, and pin the truth together — straight in your browser.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={play.href}
              className="inline-flex min-h-[54px] items-center gap-2 rounded-2xl border-[3px] border-ink bg-coral px-6 py-3 font-display text-lg text-cream shadow-[0_5px_0_#1B1F3B,inset_0_-4px_0_#C94545] transition hover:-translate-y-0.5"
            >
              {play.label} →
            </Link>
            <button
              type="button"
              onClick={() => setFilmOpen(true)}
              className="inline-flex min-h-[54px] cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-ink bg-mustard px-5 py-3 font-display text-base text-ink shadow-[0_5px_0_#1B1F3B,inset_0_-4px_0_#D3922A] transition hover:-translate-y-0.5"
            >
              <span className="grid size-6 place-items-center rounded-full border-2 border-ink bg-cream pl-0.5 text-[10px]">
                ▶
              </span>
              Watch 25s Film
            </button>
            <a
              href="#workbench"
              className="inline-flex min-h-[54px] items-center rounded-2xl border-[3px] border-ink bg-teal px-4 py-3 font-display text-sm text-ink shadow-[0_5px_0_#1B1F3B] transition hover:-translate-y-0.5"
            >
              Try the 4 Tools ↓
            </a>
          </div>
        </div>

        {/* RIGHT STACK (5 cols): Live Room Lobby + Voice Comms + Midnight Clock */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-5">

          {/* TILE 2: LIVE LOBBY SEAT WIDGET (Mustard · full 2 cols) */}
          <div className="rounded-[1.5rem] border-[4px] border-ink bg-mustard p-4 shadow-[0_6px_0_#12152B] sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-black tracking-wider text-ink uppercase">
                ● LIVE LOBBY · INVITE LINK
              </span>
              <div className="flex items-center gap-1">
                {["H", "A", "L", "D"].map((ch, idx) => (
                  <span
                    key={ch}
                    className="grid h-7 w-7 place-items-center rounded-lg border-2 border-ink bg-cream font-display text-sm text-ink shadow-[0_2px_0_#1B1F3B]"
                    style={{ transform: idx % 2 === 0 ? "rotate(-2deg)" : "rotate(2deg)" }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {[
                { name: "Sam", role: "Interviewer", img: samArt, bg: "#9B87F5" },
                { name: "Mei", role: "Photo", img: meiArt, bg: "#EF5B5B" },
                { name: "Ali", role: "Archivist", img: aliArt, bg: "#FFE6A7" },
              ].map((s) => (
                <div
                  key={s.name}
                  className="flex flex-col items-center rounded-xl border-2 border-ink bg-cream p-2 text-center shadow-[0_3px_0_#1B1F3B]"
                >
                  <div className="size-10 overflow-hidden rounded-full border-2 border-ink" style={{ backgroundColor: s.bg }}>
                    <Image src={s.img} alt={s.name} sizes="40px" className="h-full w-full object-contain pt-0.5" />
                  </div>
                  <span className="mt-1 font-display text-xs leading-none">{s.name}</span>
                  <span className="mt-0.5 text-[10px] font-black text-ink/65">{s.role}</span>
                </div>
              ))}

              {/* Interactive 4th Seat */}
              <button
                type="button"
                onClick={() => setFourthJoined((v) => !v)}
                className={cx(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-ink p-2 text-center transition",
                  fourthJoined
                    ? "bg-teal shadow-[0_3px_0_#1B1F3B]"
                    : "border-dashed bg-cream/65 hover:bg-cream",
                )}
              >
                {fourthJoined ? (
                  <>
                    <div className="size-10 overflow-hidden rounded-full border-2 border-ink bg-cream">
                      <Image src={joArt} alt="Jo" sizes="40px" className="h-full w-full object-contain pt-0.5" />
                    </div>
                    <span className="mt-1 font-display text-xs leading-none">You!</span>
                    <span className="mt-0.5 text-[10px] font-black text-ink">Tech ✓</span>
                  </>
                ) : (
                  <>
                    <span className="grid size-9 place-items-center rounded-full border-2 border-ink bg-teal font-display text-lg">
                      +
                    </span>
                    <span className="mt-1 font-display text-xs leading-none">Sit here</span>
                    <span className="mt-0.5 text-[10px] font-black text-ink/65">Tap seat</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* TILE 3: LIVE VOICE COMMS (Dusk) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-dusk p-4 text-cream shadow-[0_6px_0_#12152B]">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-black text-teal uppercase">
                <span className={cx("size-2 rounded-full", muted ? "bg-coral" : "animate-pulse bg-teal")} />
                {muted ? "VOICE MUTED" : "VOICE LIVE"}
              </span>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="cursor-pointer rounded-lg border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[10px] font-black text-ink"
              >
                {muted ? "UNMUTE" : "MUTE"}
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <div
                className="size-11 shrink-0 overflow-hidden rounded-full border-2 border-cream"
                style={{ backgroundColor: voice.color }}
              >
                <Image src={voice.img} alt={voice.who} sizes="44px" className="h-full w-full object-contain pt-0.5" />
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-black text-mustard uppercase">
                  {voice.who} · {voice.role}
                </div>
                <p className="text-xs leading-snug font-extrabold text-cream">{voice.text}</p>
              </div>
            </div>

            {/* Animated Audio Bars */}
            <div className="mt-3 flex h-5 items-end gap-1">
              {[40, 85, 55, 100, 65, 90, 45, 75, 95, 50, 70, 35].map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-full bg-teal transition-all duration-300"
                  style={{
                    height: muted ? "20%" : `${((h + ticks * 13 + i * 17) % 80) + 20}%`,
                    opacity: muted ? 0.35 : 0.95,
                  }}
                />
              ))}
            </div>
          </div>

          {/* TILE 4: MIDNIGHT CASE CLOCK (Coral) */}
          <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-coral p-4 text-cream shadow-[0_6px_0_#12152B]">
            <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase">
              <span className="rounded bg-ink px-1.5 py-0.5 text-mustard">CASE CLOCK</span>
              <span>🌧️ RAIN</span>
            </div>
            <div className="my-2 rounded-xl border-[3px] border-ink bg-night px-3 py-2 text-center font-mono text-2xl font-black tracking-widest text-moon">
              12:40:{String(ticks).padStart(2, "0")}
            </div>
            <div className="flex items-center justify-between text-xs font-black">
              <span>HALDEN LAB</span>
              <span className="rounded-md border border-ink bg-cream px-1.5 py-0.5 text-[10px] text-ink">
                7 ROOMS
              </span>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW (12 cols): Interactive Vector Floorplan + Live Clue Feed + Vote Bar + Quick Join */}

        {/* TILE 5: PURE-UI INTERACTIVE 7-ROOM SCHEMATIC (Teal · 5 cols) */}
        <div className="rounded-[1.5rem] border-[4px] border-ink bg-teal p-4 shadow-[0_6px_0_#12152B] md:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-black tracking-wider text-ink uppercase">
              📡 BUILDING SCHEMATIC · TAP A ROOM
            </span>
            <button
              type="button"
              onClick={pingTeam}
              className="cursor-pointer rounded-lg border-2 border-ink bg-mustard px-2.5 py-1 font-mono text-[10px] font-black text-ink shadow-[0_2px_0_#1B1F3B] hover:-translate-y-0.5"
            >
              + PING ROOM
            </button>
          </div>

          {/* Pure UI Blueprint Grid (Zero Painting!) */}
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border-[3px] border-ink bg-night p-2.5">
            {ROOMS.map((room) => {
              const on = room.id === activeRoom.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setActiveRoomId(room.id)}
                  className={cx(
                    "relative flex cursor-pointer flex-col justify-between rounded-xl border-2 p-2 text-left transition",
                    room.id === "gate" ? "col-span-3 sm:col-span-3" : "",
                    on
                      ? "border-mustard bg-dusk text-cream shadow-[0_0_0_2px_#F2B33D]"
                      : "border-cream/20 bg-ink text-cream/85 hover:border-teal",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[9px] font-bold text-moon/75">{room.floor}</span>
                    {room.agent && (
                      <span
                        className="rounded-full border border-ink px-1.5 py-0.2 font-mono text-[9px] font-black text-ink"
                        style={{ backgroundColor: room.color }}
                      >
                        {room.agent}
                      </span>
                    )}
                  </div>
                  <span className="mt-1 font-display text-xs leading-tight">{room.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Room Inspector Readout */}
          <div className="mt-2.5 rounded-xl border-2 border-ink bg-cream px-3 py-2 text-xs font-extrabold text-ink">
            <span className="mr-1.5 rounded bg-ink px-1.5 py-0.5 font-mono text-[10px] text-teal uppercase">
              {activeRoom.label}
            </span>
            {activeRoom.note}
          </div>
        </div>

        {/* TILE 6: LIVE CLUE ACTIVITY FEED (Cream · 4 cols) */}
        <div className="flex flex-col justify-between rounded-[1.5rem] border-[4px] border-ink bg-cream p-4 shadow-[0_6px_0_#12152B] md:col-span-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-black tracking-wider text-ink uppercase">
              ⚡ TEAM CLUE STREAM
            </span>
            <span className="rounded-full border-2 border-ink bg-mustard px-2 py-0.5 font-mono text-[10px] font-black">
              SYNCED LIVE
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {feed.map((item, idx) => (
              <div
                key={`${item.time}-${idx}`}
                className="flex items-start gap-2 rounded-xl border-2 border-ink bg-white p-2 shadow-[0_2px_0_#1B1F3B]"
              >
                <span
                  className="shrink-0 rounded-md border border-ink px-1.5 py-0.5 font-mono text-[10px] font-black text-ink"
                  style={{ backgroundColor: item.color }}
                >
                  {item.who}
                </span>
                <div className="min-w-0 flex-1 text-xs leading-snug font-extrabold text-ink">
                  {item.msg}
                </div>
                <span className="font-mono text-[10px] font-bold text-ink/50">{item.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* TILE 7 + 8: MAJORITY VOTE + QUICK ROOM JOIN (3 cols) */}
        <div className="flex flex-col gap-3 md:col-span-3">
          {/* Majority Vote Bar (Lilac) */}
          <div className="flex-1 rounded-[1.5rem] border-[4px] border-ink bg-lilac p-4 shadow-[0_6px_0_#12152B]">
            <div className="flex items-center justify-between font-mono text-[10px] font-black text-ink uppercase">
              <span>PROOF VOTE</span>
              <span>{voted ? "4 / 4 UNANIMOUS!" : "3 / 4 VOTED"}</span>
            </div>
            <div className="mt-2 h-4 w-full overflow-hidden rounded-full border-2 border-ink bg-ink p-0.5">
              <div
                className="h-full rounded-full bg-mustard transition-all duration-300"
                style={{ width: voted ? "100%" : "75%" }}
              />
            </div>
            <button
              type="button"
              onClick={() => setVoted((v) => !v)}
              className="mt-3 w-full cursor-pointer rounded-xl border-2 border-ink bg-cream py-2 font-display text-xs text-ink shadow-[0_3px_0_#1B1F3B] transition hover:-translate-y-0.5"
            >
              {voted ? "✓ OBJECTION TRIGGERED!" : "+ CAST YOUR VOTE"}
            </button>
          </div>

          {/* Quick Join Room Code (Moon) */}
          <form
            onSubmit={handleJoin}
            className="rounded-[1.5rem] border-[4px] border-ink bg-moon p-4 shadow-[0_6px_0_#12152B]"
          >
            <label htmlFor="hero-room-code" className="block font-mono text-[10px] font-black text-ink uppercase">
              GOT A FRIEND&apos;S CODE?
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="hero-room-code"
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="HALD"
                className="w-full min-w-0 rounded-xl border-2 border-ink bg-white px-3 py-2 font-mono text-sm font-black tracking-widest text-ink uppercase focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-ink px-3.5 py-2 font-display text-xs text-mustard"
              >
                JOIN
              </button>
            </div>
          </form>
        </div>
      </div>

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
    </section>
  );
}
