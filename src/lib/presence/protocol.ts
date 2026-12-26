/**
 * What phones say to each other on the live presence channel: where they stand, what they're doing, and pings.
 * Started as the W0.5 spike; the world uses it since W3.1, where `id` is the sender's player id (the LiveKit
 * identity, so receivers can check it). None of this goes through the engine; it's cosmetic and can be lost.
 * See docs/world-overhaul.md, sections 4 and 7.
 */

/** A player's position, sent at most `hz` times a second, and only while it changes. */
export type PosMessage = {
  k: "pos";
  /** Sender id (one per page load). */
  id: string;
  /** Sequence number, so receivers can count gaps. */
  n: number;
  /** Sender's clock in ms (performance.now), only compared with the sender's own earlier values. */
  t: number;
  /** Centimetres along the building. */
  x: number;
  /** Room id. */
  r: string;
  /** The world: height in cm (which floor), the x they're walking to, and whether they're running. */
  z?: number;
  to?: number;
  run?: boolean;
  /**
   * Round-trip echoes, RTCP style: for each peer heard recently, the last
   * sequence number received from them and how many ms ago it arrived. The
   * peer subtracts that hold time from its own clock to get a round trip
   * through the relay without any extra messages or synced clocks.
   */
  a?: Record<string, [seq: number, heldMs: number]>;
};

/** "Jo · searching the laptop". */
export type StatusMessage = { k: "status"; id: string; s: string };

/** A tap on a spot that everyone should look at. */
export type PingMessage = { k: "ping"; id: string; x: number; r: string; z?: number; spot?: string };

/** Sent when a phone (re)joins, so others learn its name, room and status before it moves. */
export type HelloMessage = { k: "hello"; id: string; name: string; x: number; r: string; s: string; z?: number };

/** The world's rewind (W4.3): the Archivist's slider, in minutes of the night (null when they close it), and whether they froze it. */
export type CursorMessage = { k: "cursor"; id: string; m: number | null; f: boolean };

/** The Photographer's flash (W5.1): a room lit up for a moment on every phone. */
export type FlashMessage = { k: "flash"; id: string; r: string };

/** A quick reaction sticker popped over a detective's head on every phone. */
export type EmoteMessage = { k: "emote"; id: string; e: string; l?: string };

/** Lab only: one tap starts a timed walk on every phone, so round trips get measured both ways. */
export type TestMessage = { k: "test"; id: string; seconds: number };

export type PresenceMessage = PosMessage | StatusMessage | PingMessage | HelloMessage | CursorMessage | FlashMessage | EmoteMessage | TestMessage;

/** Who is on the channel, as presence reports it (Supabase), or as hellos report it (LiveKit). */
export type Member = { id: string; name: string; x: number; r: string; s: string; z?: number };

export type TransportName = "supabase" | "livekit";

export type TransportState = "connecting" | "live" | "reconnecting" | "closed" | "error";

export type TransportEvents = {
  onMessage: (message: PresenceMessage, bytes: number) => void;
  /** The full member list whenever it changes. */
  onMembers: (members: Member[]) => void;
  onState: (state: TransportState, detail?: string) => void;
  /** Anything the service says that we'd want in a report: rate-limit errors, system messages. */
  onLog: (line: string) => void;
};

export interface PresenceTransport {
  readonly name: TransportName;
  connect(events: TransportEvents): Promise<void>;
  /** Returns the payload size in bytes, or 0 if it wasn't sent (not connected). Never falls back to HTTP. */
  send(message: PresenceMessage): number;
  /** Updates what late joiners see. The transport may throttle it. */
  setMember(member: Member): void;
  close(): Promise<void>;
}

export const encode = (message: PresenceMessage) => JSON.stringify(message);

export function decode(text: string): PresenceMessage | null {
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && typeof value.k === "string" && typeof value.id === "string" ? value : null;
  } catch {
    return null;
  }
}

export const byteLength = (text: string) => new TextEncoder().encode(text).byteLength;
