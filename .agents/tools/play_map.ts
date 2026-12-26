// What a fresh team actually meets in each case, chapter by chapter. Reads the case files; changes nothing.
import { case001 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-001.ts";
import { case002 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-002.ts";
import { case003 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-003.ts";
import { case004 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-004.ts";
import { normalizeTerm } from "file:///C:/Users/sulta/one-more-clue/src/lib/game/engine.ts";
import { readFileSync } from "node:fs";

const SKIP = new Set(["id", "kind", "look", "style", "color", "art", "hotspot", "sound", "type", "who", "effect", "time", "at"]);
const strings = (x: unknown, key = ""): string[] => {
  if (typeof x === "string") return SKIP.has(key) ? [] : [x];
  if (Array.isArray(x)) return x.flatMap((v) => strings(v, key));
  if (x && typeof x === "object") return Object.entries(x).flatMap(([k, v]) => strings(v, k));
  return [];
};
const rowsTime = (x: unknown): string[] => {
  if (Array.isArray(x)) return x.flatMap(rowsTime);
  if (x && typeof x === "object") return Object.entries(x).flatMap(([k, v]) => (k === "time" && typeof v === "string" ? [v] : rowsTime(v)));
  return [];
};
const textOf = (e: any) => [e.title, ...strings(e.body), ...rowsTime(e.body)].join(" ");
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const ROLE: Record<string, string> = { search: "Tech", interview: "Interviewer", inspect: "Photographer", crosscheck: "Archivist" };

const tests = readFileSync("C:/Users/sulta/one-more-clue/src/lib/game/cases.test.ts", "utf8");
function perfect(n: number) {
  const start = tests.indexOf(`test("Case 00${n}:`);
  const end = tests.indexOf('test("', start + 10);
  return tests.slice(start, end).split(/g\.answer\(/).map((part) => ({
    Tech: (part.match(/g\.search\(/g) ?? []).length,
    Interviewer: (part.match(/g\.ask\(/g) ?? []).length,
    Photographer: (part.match(/g\.inspect\(/g) ?? []).length,
    Archivist: (part.match(/g\.crosscheck\(/g) ?? []).length,
  }));
}

[case001, case002, case003, case004].forEach((c: any, index) => {
  const ability = Object.fromEntries(c.roles.map((r: any) => [r.id, r.ability]));
  const roleName = Object.fromEntries(c.roles.map((r: any) => [r.id, r.name]));
  console.log(`\n================ ${c.code}: ${c.title} · ${c.chapters.length} chapters · ${c.evidence.length} pieces · question budget ${c.questionBudget}`);
  const script = perfect(index + 1);
  const known = new Map<string, any>();
  let publicText = [c.briefing, ...strings(c.story), ...c.suspects.flatMap((s: any) => [s.name, s.role, s.blurb])].join(" ");
  const summary: Record<string, number> = {};
  const stuckAll: string[] = [];
  let totalWords = 0;

  c.chapters.forEach((ch: any, i: number) => {
    const n = i + 1;
    publicText += " " + [ch.intro, ...strings(ch.story)].join(" ");
    const here = c.evidence.filter((e: any) => e.chapter === n);
    const desk = here.filter((e: any) => e.access.kind === "desk");
    desk.forEach((e: any) => known.set(e.id, e));
    const hand = { fromOwn: 0, fromTeam: 0, fromStory: 0, xcheckCross: 0, xcheckOwn: 0 };
    const finds: Record<string, number> = { Tech: 0, Interviewer: 0, Photographer: 0, Archivist: 0 };
    const depth = new Map<string, number>();
    const steps: Record<number, number> = {};
    for (const e of desk) depth.set(e.id, 0);
    let round = 0;
    for (let changed = true; changed; ) {
      changed = false;
      round++;
      const norm = (list: any[]) => normalizeTerm(list.map(textOf).join(" "));
      const seen = [...known.values()];
      const before = new Set(known.keys());
      const fresh: any[] = [];
      for (const e of c.evidence.filter((x: any) => x.chapter <= n && !before.has(x.id) && (x.after ?? []).every((id: string) => before.has(id)))) {
        const a = e.access;
        let ok = false;
        if (a.kind === "interview") ok = true;
        if (a.kind === "inspect") ok = before.has(a.scene);
        if (a.kind === "crosscheck") {
          ok = a.pair.every((p: string) => before.has(p));
          if (ok) {
            const owners = a.pair.map((p: string) => known.get(p).role);
            if (owners.every((r: string) => ability[r] === "crosscheck")) hand.xcheckOwn++;
            else hand.xcheckCross++;
          }
        }
        if (a.kind === "search") {
          const hit = (t: string) => t.length >= 2;
          const own = norm(seen.filter((s) => ability[s.role] === "search"));
          const team = norm(seen.filter((s) => ability[s.role] !== "search"));
          const story = normalizeTerm(publicText);
          if (a.terms.some((t: string) => hit(t) && own.includes(t))) { ok = true; hand.fromOwn++; }
          else if (a.terms.some((t: string) => hit(t) && story.includes(t))) { ok = true; hand.fromStory++; }
          else if (a.terms.some((t: string) => hit(t) && team.includes(t))) { ok = true; hand.fromTeam++; }
        }
        if (ok) fresh.push(e);
      }
      for (const e of fresh) {
        known.set(e.id, e);
        depth.set(e.id, round);
        finds[ROLE[e.access.kind]]++;
        steps[round] = (steps[round] ?? 0) + 1;
        changed = true;
      }
    }
    const stuck = here.filter((e: any) => !known.has(e.id));
    stuck.forEach((e: any) => stuckAll.push(`ch${n} ${e.access.kind} ${e.id} [${(e.access.terms ?? []).slice(0, 6).join(",")}]`));
    const deskLine = c.roles.filter((r: any) => desk.some((e: any) => e.role === r.id)).map((r: any) => {
      const mine = desk.filter((e: any) => e.role === r.id);
      const w = mine.reduce((sum: number, e: any) => sum + words(textOf(e)), 0);
      totalWords += w;
      return `${r.name} ${mine.length}/${w}w`;
    }).join(", ");
    const storyWords = words([ch.intro, ...strings(ch.story)].join(" "));
    totalWords += storyWords;
    const avail = Object.entries(finds).map(([k, v]) => `${k} ${v}`).join(" · ");
    Object.entries(finds).forEach(([k, v]) => (summary[k] = (summary[k] ?? 0) + v));
    const min = script[i] ?? {};
    const minLine = Object.entries(min).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(" · ") || "nothing";
    const idle = Object.entries(min).filter(([, v]) => !v).map(([k]) => k).join(", ");
    console.log(`\nCh${n} "${ch.title}"${ch.checkpoint ? "" : " (final)"}`);
    console.log(`  desks (items/words): ${deskLine}`);
    console.log(`  can find:      ${avail}   | open at once ${steps[1] ?? 0}, step 2: ${steps[2] ?? 0}, step 3: ${steps[3] ?? 0}, step 4: ${steps[4] ?? 0}`);
    console.log(`  fewest needed: ${minLine}${idle ? `   | not needed: ${idle}` : ""}`);
    console.log(`  search clues:  own desk ${hand.fromOwn}, story ${hand.fromStory}, teammate ${hand.fromTeam} | cross-checks: uses teammate's evidence ${hand.xcheckCross}, own only ${hand.xcheckOwn}`);
    console.log(`  pieces that prove the checkpoint: ${ch.checkpoint ? ch.checkpoint.proves.length : "-"} | hints ${ch.hints.length}`);
  });
  const roles = Object.entries(summary).map(([k, v]) => `${k} ${v}`).join(" · ");
  const extras = c.roles.filter((r: any) => !r.core).map((r: any) => `${r.name}: ${c.evidence.filter((e: any) => e.role === r.id).length} items`).join(", ");
  const allFinds = c.evidence.filter((e: any) => e.access.kind !== "desk");
  const crossRole = (e: any) => (e.after ?? []).some((id: string) => c.evidence.find((s: any) => s.id === id)?.role !== e.role);
  const search = allFinds.filter((e: any) => e.access.kind === "search");
  console.log(`  LOCKED behind a find: ${allFinds.filter((e: any) => e.after).length} of ${allFinds.length} | Tech searches needing a teammate: ${search.filter(crossRole).length} of ${search.length} | open questions ${allFinds.filter((e: any) => e.access.kind === "interview" && !e.after).length} of budget ${c.questionBudget}`);
  console.log(`\n  TOTAL finds by role: ${roles}`);
  console.log(`  5th/6th player (no ability): ${extras}`);
  console.log(`  reading: ${totalWords} words on desks and story · about ${Math.round(totalWords / 200)} min if read once silently`);
  console.log(`  unreachable without guessing: ${stuckAll.length ? stuckAll.join(" | ") : "none"}`);
});
