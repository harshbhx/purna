// Somebody who practises properly, day by day, ending today: person.mjs <days> <out.json> [seed] [reach at first] [reach at last]. Simulated,
// played by the real engine: a sitting of five to ten rounds on most days, some days two, some none, two tired days, a dizzy one, a check
// every two weeks, and a therapist's choice for a while.
import { writeFileSync } from "node:fs";
import { runPerson, type Habits } from "../tools/test/bench";
import { rng } from "../Assets/Scripts/Core/Rng";
import { summarySentence } from "../Assets/Scripts/Core/Report";
import { makeSessionId } from "../Assets/Scripts/Core/PurnaEngine";
import { nextRound } from "../family/web/src/lib/play-settings";
import type { SessionJson } from "../family/web/src/lib/types";
const bell = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const [days, out, seed = "5", from = "8", to = "19"] = process.argv.slice(2), N = Number(days), r = rng(Number(seed) * 977 + 3), all: SessionJson[] = [];
const h: Habits = { edge: Number(from), cued: Number(from) + 9, pace: [1.3, 2.9], passed: 0.03, patience: 18, strays: 0.02, repeats: 0.1 };
const today = new Date(); let i = 0, checks = 0;
const play = (t: Date, by: number, set: object, felt: "fine" | "tired" | "dizzy") => {
  const s = runPerson("leftNeglect", 700_000 + i, { ...h, edge: h.edge + by, cued: h.cued + by }, { theme: "lamps", ...set });
  s.startedAt = t.toISOString(); s.comfort = felt; s.lensVersion += "-web"; s.sessionId = makeSessionId(+t, ((i++ * 7919) % 100000) / 100000); s.summary = summarySentence(s);
  all.push(s); return s;
};
for (let d = 0; d < N; d++) {
  const ago = N - 1 - d, on = (hh: number, mm: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago, hh, mm);
  const luck = bell(r) * 4, grown = ((Number(to) - Number(from)) * d) / (N - 1), none = r() < 0.18 && ago > 0, tiredDay = d === N - 14 || d === N - 3, dizzy = d === N - 21;
  if (none && !tiredDay && !dizzy) continue;
  const sittings = r() < 0.15 && !tiredDay && !dizzy && ago > 0 ? 2 : 1;
  for (let q = 0; q < sittings; q++) {
    let t = on(q ? 17 : ago ? 9 : 0, ago ? 20 + Math.floor(r() * 30) : 5);
    const n = dizzy ? 2 : tiredDay ? 4 : 5 + Math.floor(r() * 6);
    if (!q && d % 14 === 4) { const s = play(t, luck + grown, { check: "ABCD"[checks++ % 4] }, "fine"); t = new Date(+t + (s.durationS + 40) * 1000); }
    for (let k = 0; k < n; k++) {
      const theirs = d >= N - 18 && d < N - 10, set = theirs ? { preset: "standard" as const, hintDelayS: 6 } : nextRound("auto", all.slice(-24).reverse(), [], +t);
      const s = play(t, luck + grown - (8 * k) / 9 - (tiredDay ? 6 : 0), { adaptiveDelay: true, ...set }, k === n - 1 && dizzy ? "dizzy" : k === n - 1 && tiredDay ? "tired" : "fine");
      t = new Date(+t + (s.durationS + 12 + r() * 14) * 1000);
    }
  }
}
writeFileSync(out, JSON.stringify(all));
const levels = new Map<string, number>(); for (const s of all) { const w = s.settings.check ? "check" : `${s.settings.preset} ${s.settings.hintDelayS} s`; levels.set(w, (levels.get(w) ?? 0) + 1); }
console.log(all.length, "rounds on", new Set(all.map((s) => new Date(s.startedAt).toDateString())).size, "days;", (JSON.stringify(all).length / 1e6).toFixed(2), "MB;", [...levels].map(([w, n]) => `${w}: ${n}`).join(", "));
