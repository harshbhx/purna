// What came out of a run on the pretend headsets: web/src/data/headsets.json, which the Devices page shows. A device's entry is
// written after a run of all of its tests, with the day and the commit; the others stay as they were. All of it was simulated,
// and it's called that wherever it's shown.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";
import { DEVICES, type Device, type Input } from "./devices";

export interface Played {
  id: string; name: string;
  /** What opens there: their own room through cameras or through clear lenses, an evening room, or their own room on a phone's screen. */
  opens: "own" | "clear" | "room" | "phone";
  /** Every way a round was played there. `head`: looking and holding still, with nothing to press. */
  presses: ("hands" | "controllers" | "eyes" | "tap" | "head")[];
  /** Whole rounds, with every whole lamp found. */
  rounds: number;
  /** Steps that did what they should, of how many; and the most draws any picture took, for both eyes. */
  passed: number; steps: number; draws: number;
  date: string; commit: string;
  /** What only a real one can tell. */
  notes: string[];
}
/** The day and the commit are the oldest entry's, so they hold for all of them. */
export interface Headsets { date: string; commit: string; how: string; headsets: Played[] }

const here = dirname(fileURLToPath(import.meta.url)), family = resolve(here, "../.."), FILE = resolve(family, "web/src/data/headsets.json");
const WAYS = ["hands", "controllers", "eyes", "tap", "head"] as const;
const noted = (t: TestCase, type: string) => t.annotations.filter((a) => a.type === type).map((a) => a.description ?? "");
const git = (...args: string[]) => execFileSync("git", args, { cwd: here, encoding: "utf8" }).trim();
const opensOn = (d: Device): Played["opens"] => (d.opens === "immersive-vr" ? "room" : d.input === "taps" ? "phone" : d.ownRoom === "clear" ? "clear" : "own");
/** When anything in a folder was last changed, but for the result itself. */
const newest = (dir: string): number => Math.max(0, ...readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== "headsets.json").map((f) => statSync(resolve(f.parentPath, f.name)).mtimeMs));

export default class Result implements Reporter {
  private last = new Map<string, { t: TestCase; r: TestResult }>();
  private commit = "";
  onBegin() { this.commit = git("rev-parse", "--short", "HEAD"); }
  onTestEnd(t: TestCase, r: TestResult) { this.last.set(t.id, { t, r }); }          // the last try of each, where there's more than one
  onEnd() {
    const date = new Date().toISOString().slice(0, 10), ran: { d: Played; all: boolean; triangles: number; failed: string[] }[] = [];
    for (const d of DEVICES) {
      const mine = [...this.last.values()].filter(({ t, r }) => t.parent.title === d.name && r.status !== "skipped");
      if (!mine.length) continue;
      let steps = 0, draws = 0, triangles = 0, rounds = 0;
      const failed: string[] = [], pressed = new Set<Input>();
      for (const { t, r } of mine) {
        const all = r.steps.filter((s) => s.category === "test.step"), bad = all.filter((s) => s.error), whole = noted(t, "round").length;
        steps += all.length;
        for (const s of bad) failed.push(`${t.title}: ${s.title}`);
        if (r.status !== "passed" && !bad.length) { steps++; failed.push(t.title); }     // it went wrong between two steps, or before the first
        rounds += whole;
        if (whole) pressed.add(noted(t, "with").pop() as Input);
        for (const c of noted(t, "cost")) { const [a, b] = c.split(" ").map(Number); draws = Math.max(draws, a); triangles = Math.max(triangles, b); }
      }
      const presses = WAYS.filter((w) => pressed.has(w === "tap" ? "taps" : w));
      ran.push({ d: { id: d.id, name: d.name, opens: opensOn(d), presses, rounds, passed: steps - failed.length, steps, draws, date, commit: this.commit, notes: d.notes }, all: mine.some(({ t }) => noted(t, "of").includes(`${mine.length}`)), triangles, failed });
    }
    if (!ran.length) return;
    const table = ["| Device | Opens | Rounds played with | Whole rounds | Steps | Dearest picture | Didn't work |", "|---|---|---|---|---|---|---|", ...ran.map(({ d, all, triangles, failed }) => `| ${d.name}${all ? "" : " (some of its tests)"} | ${d.opens} | ${d.presses.join(", ")} | ${d.rounds} | ${d.passed} of ${d.steps} | ${d.draws} draws, ${triangles} triangles | ${failed.join("; ")} |`)].join("\n");
    console.log(`\nSimulated:\n${table}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Simulated headsets\n${table}\n`);
    const whole = ran.filter((r) => r.all && r.d.rounds).map((r) => r.d);
    if (process.env.CI || !whole.length) return;
    // The entry names a commit, so what was played has to be that commit.
    const SOURCE = ["web/src", "../Assets/Scripts/Core"].map((p) => resolve(family, p)), page = resolve(family, "dist/xr.html");
    if (git("status", "--porcelain", "--", ...SOURCE, ":(top,exclude)*headsets.json") || !existsSync(page) || Math.max(...SOURCE.map(newest)) > statSync(page).mtimeMs) { console.log("headsets.json stays as it was: the built site isn't the committed one (npm run build)."); return; }
    const was = existsSync(FILE) ? (JSON.parse(readFileSync(FILE, "utf8")) as Headsets).headsets.filter((d) => d.commit) : [], now = new Map([...was, ...whole].map((d) => [d.id, d]));
    const { version } = JSON.parse(readFileSync(resolve(family, "node_modules/iwer/package.json"), "utf8")) as { version: string }, headsets = DEVICES.flatMap((d) => now.get(d.id) ?? []);
    const oldest = headsets.reduce((a, b) => (b.date < a.date || (b.date === a.date && a.commit === this.commit) ? b : a));
    const out: Headsets = { date: oldest.date, commit: oldest.commit, how: `Simulated: Meta's WebXR emulator (IWER ${version}) in Chrome, told what each maker has written down`, headsets };
    writeFileSync(FILE, `${JSON.stringify(out, null, 1)}\n`);
    console.log(`headsets.json: ${whole.map((d) => d.name).join(", ")}`);
  }
}
