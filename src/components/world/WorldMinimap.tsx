"use client";

import { useLayoutEffect, useRef } from "react";
import { isZoomedOut, roomInView } from "@/lib/world/camera";
import { PING_MS } from "@/lib/world/presence";
import type { WorldPlate } from "@/lib/world/plates";
import type { WorldState } from "@/lib/world/store";
import { useWorld, useWorldStore } from "./useWorld";

/** The minimap's width in CSS px; its height follows the plate. */
const WIDTH = 160;

/** Where a world point sits on the minimap, as CSS percentages. */
const percentOf = (plate: WorldPlate, x: number, z: number) => ({
  left: `${((x - plate.extent.x0) / (plate.extent.x1 - plate.extent.x0)) * 100}%`,
  top: `${((plate.extent.z1 - z) / (plate.extent.z1 - plate.extent.z0)) * 100}%`,
});

/**
 * A small map of the whole building in the corner (W2.2): the painted plate shrunk down, a frame for what the
 * camera shows, a dot for everyone, and each room as a button that takes the camera there. The frame and the
 * room you're in move with the camera through a store subscription, never a React render. It hides when the
 * whole building is already on screen.
 */
export function WorldMinimap({
  plate,
  picture,
  mine,
}: {
  plate: WorldPlate;
  picture: string;
  mine: string | null;
}) {
  const store = useWorldStore();
  const look = useWorld((s) => s.look);
  const shown = useWorld(
    (s) => s.status.stage === "ready" && !isZoomedOut(s.camera, s.range),
  );
  const frame = useRef<HTMLDivElement>(null);
  const pings = useWorld((s) => s.pings);
  const litKey = useWorld((s) => (s.view?.phase === "investigation" ? s.view.helps.lit.join("|") : ""));
  const litRooms = litKey ? litKey.split("|") : [];
  const rooms = useRef(new Map<string, HTMLButtonElement>());
  const dots = useRef(new Map<string, HTMLSpanElement>());
  const height = Math.round((WIDTH * plate.size.h) / plate.size.w);
  const pct = (x: number, z: number) => percentOf(plate, x, z);

  useLayoutEffect(() => {
    let current: string | null = null;
    const place = (s: WorldState) => {
      const node = frame.current;
      if (node && s.viewport.w > 0) {
        const k = WIDTH / plate.size.w;
        const w = (s.viewport.w / s.camera.zoom) * k;
        const h = (s.viewport.h / s.camera.zoom) * k;
        node.style.transform = `translate(${(s.camera.x * k - w / 2).toFixed(1)}px, ${(s.camera.y * k - h / 2).toFixed(1)}px)`;
        node.style.width = `${w.toFixed(1)}px`;
        node.style.height = `${h.toFixed(1)}px`;
      }
      for (const person of plate.people) {
        const dot = dots.current.get(person.id);
        const at = s.positions[person.id] ?? person;
        if (dot) Object.assign(dot.style, percentOf(plate, at.x, at.z + 40));
      }
      const here = roomInView(plate, s.camera);
      if (here === current) return;
      current = here;
      for (const [id, button] of rooms.current)
        button.dataset.here = String(id === here);
    };
    place(store.getState());
    return store.subscribe((s, prev) => {
      if (s.camera !== prev.camera || s.viewport !== prev.viewport || s.positions !== prev.positions) place(s);
    });
  }, [store, plate]);

  return (
    <nav
      aria-label="Map of the building"
      hidden={!shown}
      className="pointer-events-auto relative overflow-hidden rounded-xl border-2 border-ink/80 bg-night shadow-pop-sm"
      style={{ width: WIDTH, height }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the plate is already a content-hashed static file */}
      <img
        src={picture}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 size-full opacity-80"
      />
      {plate.rooms.map((room) => {
        const a = pct(room.x0, room.z1);
        const b = pct(room.x1, room.z0);
        const lit = litRooms.includes(room.id);
        return (
          <button
            key={room.id}
            ref={(node) => {
              if (node) rooms.current.set(room.id, node);
              else rooms.current.delete(room.id);
            }}
            type="button"
            aria-label={lit ? `Show ${room.name} (lit: something here)` : `Show ${room.name}`}
            onClick={() => look({ kind: "room", id: room.id })}
            className={
              lit
                ? "absolute animate-pulse rounded-[3px] border border-mustard bg-mustard/25 transition-colors hover:border-cream/90 data-[here=true]:border-mustard data-[here=true]:bg-mustard/35"
                : "absolute rounded-[3px] border border-cream/25 transition-colors hover:border-cream/80 data-[here=true]:border-mustard data-[here=true]:bg-mustard/15"
            }
            style={{
              left: a.left,
              top: a.top,
              width: `calc(${b.left} - ${a.left})`,
              height: `calc(${b.top} - ${a.top})`,
            }}
          />
        );
      })}
      {plate.people.map((person) => {
        const at = pct(person.x, person.z + 40);
        const me = person.id === mine;
        return (
          <span
            key={person.id}
            ref={(node) => {
              if (node) dots.current.set(person.id, node);
              else dots.current.delete(person.id);
            }}
            aria-hidden="true"
            className={
              me
                ? "pointer-events-none absolute size-2.5 -translate-1/2 rounded-full border-2 border-ink bg-mustard shadow-[0_0_6px_rgba(242,179,61,0.9)]"
                : person.detective
                  ? "pointer-events-none absolute size-2 -translate-1/2 rounded-full border border-ink bg-teal"
                  : "pointer-events-none absolute size-1.5 -translate-1/2 rounded-full bg-cream/75"
            }
            style={at}
          />
        );
      })}
      {pings
        .filter((p) => Date.now() - p.at < PING_MS)
        .map((p) => (
          <span
            key={`${p.by}:${p.at}`}
            aria-hidden="true"
            className="pointer-events-none absolute size-3 -translate-1/2 animate-ping rounded-full bg-coral"
            style={percentOf(plate, p.x, p.z)}
          />
        ))}
      <div
        ref={frame}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 rounded-sm border-2 border-cream shadow-[0_0_0_1px_rgb(0_0_0/0.5)]"
      />
    </nav>
  );
}
