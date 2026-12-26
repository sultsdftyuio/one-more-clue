#!/usr/bin/env node
/**
 * Read daily & per-source funnel counters.
 *
 * Usage:
 *   npm run funnel                # local dev (.data/funnel.json), last 14 days
 *   npm run funnel -- --live      # live Upstash Redis (uses .env.local), last 14 days
 *   npm run funnel -- --live --days 30
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Redis } from "@upstash/redis";

const args = process.argv.slice(2);
const live = args.includes("--live");
const daysFlag = args.indexOf("--days");
const days = Math.max(1, Math.min(90, Number(daysFlag >= 0 ? args[daysFlag + 1] : 14) || 14));

function lastNDays(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

async function loadEnvLocal() {
  try {
    const text = await readFile(join(process.cwd(), ".env.local"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const [, key, raw] = m;
      if (process.env[key]) continue;
      process.env[key] = raw.replace(/^["']|["']$/g, "");
    }
  } catch {
    // .env.local is optional when env vars are already exported.
  }
}

async function fetchLive(dayList) {
  await loadEnvLocal();
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    console.error("Missing KV_REST_API_URL / KV_REST_API_TOKEN in .env.local or environment.");
    process.exit(1);
  }
  const redis = new Redis({ url, token });
  const pipe = redis.pipeline();
  for (const day of dayList) pipe.hgetall(`funnel:day:${day}`);
  const results = await pipe.exec();
  const map = {};
  dayList.forEach((day, i) => {
    const row = results[i];
    if (row && typeof row === "object") {
      const nums = {};
      for (const [k, v] of Object.entries(row)) nums[k] = Number(v) || 0;
      map[day] = nums;
    }
  });
  return map;
}

async function fetchLocal() {
  try {
    const text = await readFile(join(process.cwd(), ".data", "funnel.json"), "utf8");
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function pad(str, width, right = false) {
  const s = String(str);
  return right ? s.padStart(width) : s.padEnd(width);
}

function printTable(title, headers, rows) {
  console.log(`\n${title}`);
  if (!rows.length) {
    console.log("  (no events recorded yet)");
    return;
  }
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  console.log("  " + headers.map((h, i) => pad(h, widths[i], i > 0)).join("  "));
  console.log("  " + widths.map((w) => "-".repeat(w)).join("  "));
  for (const row of rows) {
    console.log("  " + row.map((cell, i) => pad(cell, widths[i], i > 0)).join("  "));
  }
}

const dayList = lastNDays(days);
const data = live ? await fetchLive(dayList) : await fetchLocal();

console.log(`One More Clue funnel (${live ? "LIVE Redis" : "local .data/funnel.json"} · last ${days} days)`);

// 1. Daily totals
const dailyRows = [];
const bySource = {};
const byCase = {};

for (const day of dayList) {
  const bucket = data[day];
  if (!bucket || !Object.keys(bucket).length) continue;
  dailyRows.push([
    day,
    bucket.visit || 0,
    bucket.room_created || 0,
    bucket.game_started || 0,
    bucket.case_finished || 0,
    bucket.share_clicked || 0,
    bucket.notify_signup || 0,
  ]);
  for (const [field, count] of Object.entries(bucket)) {
    if (field.startsWith("src:")) {
      const [, src, evt] = field.split(":");
      if (src && evt) {
        bySource[src] ??= {};
        bySource[src][evt] = (bySource[src][evt] || 0) + Number(count);
      }
    } else if (field.startsWith("case:")) {
      const [, cid, evt] = field.split(":");
      if (cid && evt) {
        byCase[cid] ??= {};
        byCase[cid][evt] = (byCase[cid][evt] || 0) + Number(count);
      }
    }
  }
}

printTable("By day", ["Date", "Visits", "Rooms", "Started", "Finished", "Shared", "Waitlist"], dailyRows);

// 2. By source (?ref=...)
const sourceRows = Object.entries(bySource)
  .sort((a, b) => (b[1].visit || 0) - (a[1].visit || 0) || (b[1].room_created || 0) - (a[1].room_created || 0))
  .map(([src, c]) => {
    const visits = c.visit || 0;
    const rooms = c.room_created || 0;
    const rate = visits > 0 ? `${Math.round((rooms / visits) * 100)}%` : "-";
    return [src, visits, rooms, c.game_started || 0, c.case_finished || 0, c.share_clicked || 0, rate];
  });

printTable("By source (?ref=...)", ["Source", "Visits", "Rooms", "Started", "Finished", "Shared", "Room/Visit"], sourceRows);

// 3. By case
const caseRows = Object.entries(byCase)
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([cid, c]) => [cid, c.room_created || 0, c.game_started || 0, c.case_finished || 0, c.share_clicked || 0]);

if (caseRows.length) {
  printTable("By case", ["Case", "Rooms", "Started", "Finished", "Shared"], caseRows);
}
console.log("");
