/**
 * Pure funnel event & traffic-source normalization shared by browser and server.
 * No Node/Redis imports so client bundles stay tiny and `npm test` covers it directly.
 */
export const FUNNEL_EVENTS = [
  "visit",
  "warmup_accused",
  "warmup_solved",
  "share_clicked",
  "notify_signup",
  "room_created",
  "game_started",
  "chapter_opened",
  "case_finished",
  "voice_joined",
  "feedback_sent",
] as const;

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

const EVENT_SET = new Set<string>(FUNNEL_EVENTS);

export function isFunnelEvent(value: unknown): value is FunnelEvent {
  return typeof value === "string" && EVENT_SET.has(value);
}

/** Keeps source tags (`?ref=reddit`, `?utm_source=tiktok`) short, lowercase, and Redis-safe. */
export function normalizeSource(raw?: string | null): string {
  if (!raw) return "direct";
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return cleaned || "direct";
}

export function normalizeCaseId(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "")
    .slice(0, 24);
  return cleaned || null;
}

const KNOWN_REFERRERS: Array<[RegExp, string]> = [
  [/(^|\.)reddit\.com$/, "reddit"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)discord\.(com|gg)$/, "discord"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)itch\.io$/, "itch"],
  [/(^|\.)producthunt\.com$/, "producthunt"],
  [/(^|\.)facebook\.com$/, "facebook"],
  [/(^|\.)threads\.net$/, "threads"],
];

/** Turns an external `document.referrer` into a clean source slug (or "direct"). */
export function sourceFromReferrer(referrer?: string | null, currentHost?: string | null): string {
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
    const own = (currentHost ?? "").toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
    if (!host || (own && host === own)) return "direct";
    for (const [pattern, name] of KNOWN_REFERRERS) {
      if (pattern.test(host)) return name;
    }
    return normalizeSource(host.replace(/\./g, "-"));
  } catch {
    return "direct";
  }
}

/** UTC calendar day key (YYYY-MM-DD) used for daily Redis hashes. */
export function dayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
