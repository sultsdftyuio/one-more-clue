// Who has something to do the moment each chapter opens, for a team that has followed every earlier lead.
import { case001 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-001.ts";
import { case002 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-002.ts";
import { case003 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-003.ts";
import { case004 } from "file:///C:/Users/sulta/one-more-clue/src/data/cases/case-004.ts";

const ROLE: Record<string, string> = { search: "Tech", interview: "Interviewer", inspect: "Photographer", crosscheck: "Archivist" };
let idle = 0;
let total = 0;
for (const c of [case001, case002, case003, case004] as any[]) {
  const known = new Set<string>();
  c.chapters.forEach((_: any, i: number) => {
    const n = i + 1;
    c.evidence.filter((e: any) => e.chapter <= n && e.access.kind === "desk").forEach((e: any) => known.add(e.id));
    const ready = (e: any) => {
      if (known.has(e.id) || e.chapter > n || e.access.kind === "desk") return false;
      if (!(e.after ?? []).every((id: string) => known.has(id))) return false;
      if (e.access.kind === "inspect") return known.has(e.access.scene);
      if (e.access.kind === "crosscheck") return e.access.pair.every((id: string) => known.has(id));
      return true;
    };
    const first = c.evidence.filter(ready);
    const moves: Record<string, number> = { Tech: 0, Interviewer: 0, Photographer: 0, Archivist: 0 };
    first.forEach((e: any) => (moves[ROLE[e.access.kind]] += 1));
    const none = Object.entries(moves).filter(([, v]) => !v).map(([k]) => k);
    idle += none.length;
    total += 4;
    console.log(`${c.code} ch${n}: ${Object.entries(moves).map(([k, v]) => `${k} ${v}`).join(" · ")}${none.length ? `   <- waiting: ${none.join(", ")}` : ""}`);
    for (let grow = true; grow; ) {
      const next = c.evidence.filter(ready);
      next.forEach((e: any) => known.add(e.id));
      grow = next.length > 0;
    }
  });
}
console.log(`\nwaiting at chapter start: ${idle} of ${total} role-chapters`);
