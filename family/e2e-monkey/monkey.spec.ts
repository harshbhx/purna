// Robots that press anything, for as long as they're told to (docs/06-TESTING.md §4):
//   MINUTES=5 npm run monkey                       robots on every kind of screen, each life with a new seed
//   SEED=123456 npm run monkey -- --project=phone  the same life again
//   TRAIL=trail.json npm run monkey -- --project=phone    the short trail that a robot wrote down
import { expect, test, type Browser, type BrowserContextOptions, type TestInfo } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dice } from "./chance";
import { begin, choose, type Mood, type Pressed } from "./choose";
import { inWords, Robot, type Start, type Step } from "./robot";
import { again, shorter } from "./shorter";

const env = process.env, MINUTES = Number(env.MINUTES ?? 5), ROBOTS = env.SEED || env.TRAIL ? 1 : Number(env.ROBOTS ?? 3), FROM = Number(env.FROM ?? Math.floor(Date.now() / 1000) % 1_000_000) * 1000, STEPS = Number(env.STEPS ?? 140), OUT = env.OUT ?? "test-results/monkey";
/** Mistakes that leave nothing to go on with. The others are written down once, and the robot goes on. */
const END = /^(error|console|server|crash|lost|silent|stuck|empty|waits)/;
/** Looked at by a person, and right as it is. */
const SETTLED: [RegExp, string][] = [
  [/^focus: \/(hi|gu)? /, "Turn the plate: the film goes on to its next line, and the button is put out of reach with its own. Tab goes on from there."],
];
const tell = (kind: string, x: unknown) => console.log(`MONKEY ${kind} ${JSON.stringify(x)}`);
/** The first robot of this run to meet a mistake looks into it; the others go on. */
const first = (sign: string) => { try { mkdirSync(`${OUT}/known/${createHash("sha1").update(sign).digest("hex").slice(0, 12)}`, { recursive: false }); return true; } catch { return false; } };

const deviceOf = (info: TestInfo): BrowserContextOptions => { const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = info.project.use; return { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch }; };

for (let robot = 0; robot < ROBOTS; robot++) {
  test(`robot ${robot + 1}`, async ({ browser, request }, info) => {
    test.setTimeout((MINUTES * 60 + 400) * 1000);
    mkdirSync(`${OUT}/known`, { recursive: true });
    const port = Number(new URL(info.project.use.baseURL!).port), device = deviceOf(info), end = Date.now() + MINUTES * 60_000, pressed: Pressed = new Map();
    const make = (b: Start) => () => new Robot(browser as Browser, request, port, b, device).born();
    const all = { steps: 0, rounds: 0, lives: 0, noted: {} as Record<string, number>, signs: {} as Record<string, number> }, told: string[] = [];

    if (env.TRAIL) {
      const t = JSON.parse(readFileSync(env.TRAIL, "utf8")) as { start: Start; steps: Step[]; sign: string };
      const n = await again(make(t.start), t.steps, t.sign);
      expect(n, `it went wrong again: ${t.sign}`).toBe(0);
      return;
    }
    const ended = async (life: number) => {
      const seed = env.SEED ? Number(env.SEED) : FROM + robot * 10_000_000 + life, d = dice(seed), start = begin(seed, d), r = await make(start)(), mood: Mood = { hurry: d.next(), keysFor: d.odds(0.06) ? 40 : 0, pressed: env.SEED ? new Map() : pressed };
      const met = new Set<string>();
      try {
        for (let i = 0; i < STEPS && (env.SEED || Date.now() < end); i++) {
          const s: Step = { ...choose(r, d, mood), after: d.odds(mood.hurry * 0.5) ? 0 : d.of([80, 150, 300, 600]) };
          await r.act(s);
          await new Promise((ok) => setTimeout(ok, s.after));
          await r.see();
          const fresh = r.wrongs.filter((w) => !met.has(w.sign) && !SETTLED.some(([re]) => re.test(w.sign)));
          for (const w of fresh) {
            met.add(w.sign);
            all.signs[w.sign] = (all.signs[w.sign] ?? 0) + 1;
            if (!first(w.sign)) continue;
            const name = createHash("sha1").update(w.sign).digest("hex").slice(0, 8), trail = [...r.trail];
            tell("found", { name, sign: w.sign, what: w.what, seed, project: info.project.name, step: r.steps, start, last: trail.slice(-12).map(inWords) });
            await r.page?.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 60, timeout: 8000 }).catch(() => {});
            const short = env.QUICK ? { steps: trail, sure: "not tried" } : await shorter(make(start), trail, w.sign, Date.now() + (END.test(w.sign) ? 110_000 : 45_000));
            writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ sign: w.sign, what: w.what, project: info.project.name, start, steps: short.steps }));
            tell("short", { name, sign: w.sign, sure: short.sure, n: short.steps.length, steps: short.steps.slice(-30).map(inWords) });
            // Only what goes wrong again fails the run. What was seen once stands in the log.
            if (/^[1-9]/.test(short.sure)) told.push(`${w.what}\n    SEED=${seed} npm run monkey -- --project=${info.project.name}   or by hand (${short.sure}):\n${short.steps.slice(-30).map((x, k) => `    ${k + 1}. ${inWords(x)}`).join("\n")}`);
          }
          if (fresh.some((w) => END.test(w.sign))) break;
        }
      } finally {
        all.steps += r.steps; all.rounds += r.rounds.size; all.lives++;
        for (const [k, n] of r.noted) all.noted[k] = (all.noted[k] ?? 0) + n;
        await r.dies();
      }
    };
    for (let life = 0; life === 0 || (!env.SEED && Date.now() < end - 5000); life++) await ended(life).catch((e: Error) => { all.lives++; tell("robot fell over", { life, why: String(e.stack ?? e).slice(0, 700) }); });
    tell("done", { project: info.project.name, robot, ...all });
    expect(told, `${told.length} things went wrong:\n${told.join("\n\n")}\n`).toEqual([]);
  });
}
