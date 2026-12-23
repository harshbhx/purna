// What came out of a run on every pretend headset, for the Devices page: web/public/data/headsets.json. Written only after a run of
// all of them, so it never mixes two versions. Everything in it was simulated, and it says so itself.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { FullConfig, Reporter, TestCase, TestResult } from "@playwright/test/reporter";
import { DEVICES, type Input } from "./devices";

export interface Outcome {
  id: string; name: string; browser: string;
  /** What Purna opened there: their own room, seen through cameras or through clear lenses, or a virtual one. */
  opened: "cameras" | "clear" | "virtual";
  /** What everything was pressed with. */
  pressed: Input[];
  /** Steps that did what they should, of how many that were tried; and the ones that didn't. */
  passed: number; steps: number; failed: string[];
  /** The dearest picture of all, for both eyes. */
  draws: number; triangles: number;
  /** What nobody has written down about it, so the simulation had to take it for something. */
  unsure: string[]; sources: string[];
}
export interface Headsets { simulated: true; how: string; date: string; commit: string; devices: Outcome[] }

const here = dirname(fileURLToPath(import.meta.url)), FILE = resolve(here, "../../web/public/data/headsets.json");
const noted = (t: TestCase, type: string) => t.annotations.filter((a) => a.type === type).map((a) => a.description ?? "");

export default class Result implements Reporter {
  private last = new Map<string, { t: TestCase; r: TestResult }>();
  private whole = false;
  onBegin(config: FullConfig) { this.whole = String(config.grep) === "/.*/" && !config.grepInvert && !config.shard; }
  onTestEnd(t: TestCase, r: TestResult) { this.last.set(t.id, { t, r }); }          // the last try of each, where there's more than one
  onEnd() {
    const devices = DEVICES.flatMap((d): Outcome[] => {
      const mine = [...this.last.values()].filter(({ t, r }) => t.parent.title === d.name && r.status !== "skipped");
      if (!mine.length) return [];
      let steps = 0, draws = 0, triangles = 0;
      const failed: string[] = [], pressed = new Set<Input>([d.input]);
      for (const { t, r } of mine) {
        const all = r.steps.filter((s) => s.category === "test.step"), bad = all.filter((s) => s.error);
        steps += all.length;
        for (const s of bad) failed.push(`${t.title}: ${s.title}`);
        if (r.status !== "passed" && !bad.length) { steps++; failed.push(t.title); }     // it went wrong between two steps, or before the first
        for (const w of noted(t, "with")) pressed.add(w as Input);
        for (const c of noted(t, "cost")) { const [a, b] = c.split(" ").map(Number); draws = Math.max(draws, a); triangles = Math.max(triangles, b); }
      }
      return [{ id: d.id, name: d.name, browser: d.browser, opened: d.opens === "immersive-vr" ? "virtual" : d.ownRoom ?? "virtual", pressed: [...pressed], passed: steps - failed.length, steps, failed, draws, triangles, unsure: d.unsure ?? [], sources: d.sources }];
    });
    const table = ["| Device | Opened | Pressed with | Steps | Dearest picture | Didn't work |", "|---|---|---|---|---|---|", ...devices.map((d) => `| ${d.name} | ${d.opened} | ${d.pressed.join(", ")} | ${d.passed} of ${d.steps} | ${d.draws} draws, ${d.triangles} triangles | ${d.failed.join("; ") || ""} |`)].join("\n");
    console.log(`\nSimulated:\n${table}\n`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Simulated headsets\n${table}\n`);
    if (!this.whole || process.env.CI || devices.length < DEVICES.length) return;
    const iwer = (JSON.parse(readFileSync(resolve(here, "../../node_modules/iwer/package.json"), "utf8")) as { version: string }).version;
    const out: Headsets = { simulated: true, how: `Meta's WebXR emulator (IWER ${iwer}) in Chrome, told what each maker has written down`, date: new Date().toISOString().slice(0, 10), commit: execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: here, encoding: "utf8" }).trim(), devices };
    mkdirSync(dirname(FILE), { recursive: true });
    writeFileSync(FILE, `${JSON.stringify(out, null, 1)}\n`);
  }
}
