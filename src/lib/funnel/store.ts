import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Redis } from "@upstash/redis";
import { redisConfigured } from "@/lib/waitlist/redis-store";
import { dayKey, normalizeCaseId, normalizeSource, type FunnelEvent } from "./normalize";

const KEY_PREFIX = "funnel:day:";
/** Keep 90 days of daily funnel hashes in Redis before auto-expiring. */
const TTL_SECONDS = 90 * 24 * 60 * 60;
const FILE = join(process.cwd(), ".data", "funnel.json");

export type FunnelRecordInput = {
  event: FunnelEvent;
  source?: string | null;
  caseId?: string | null;
  at?: Date;
};

type LocalFunnelFile = Record<string, Record<string, number>>;

/**
 * Increments lightweight daily funnel counters:
 * - Upstash Redis in production (or when ROOMS_STORE=redis), 1 pipeline per event.
 * - `.data/funnel.json` in local dev so testing never burns Redis quota.
 */
export async function recordFunnelEvent(input: FunnelRecordInput) {
  const day = dayKey(input.at);
  const source = normalizeSource(input.source);
  const caseId = normalizeCaseId(input.caseId);

  const fields = [input.event, `src:${source}:${input.event}`];
  if (caseId) fields.push(`case:${caseId}:${input.event}`);

  const useRedis = process.env.NODE_ENV === "production" || process.env.ROOMS_STORE === "redis";
  if (useRedis && redisConfigured()) {
    const redis = Redis.fromEnv();
    const key = `${KEY_PREFIX}${day}`;
    const pipe = redis.pipeline();
    for (const field of fields) pipe.hincrby(key, field, 1);
    pipe.expire(key, TTL_SECONDS);
    await pipe.exec();
    return;
  }

  const data: LocalFunnelFile = await readFile(FILE, "utf8")
    .then((text) => JSON.parse(text))
    .catch(() => ({}));
  const bucket = (data[day] ??= {});
  for (const field of fields) {
    bucket[field] = (bucket[field] ?? 0) + 1;
  }
  await mkdir(dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(data, null, 2));
}
