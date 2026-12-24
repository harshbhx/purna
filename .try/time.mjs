// The clock of a round against the clock on the wall: hidden, asleep, paused, slowed, put back; and what is heard meanwhile.
import { launch, open, say, state, record, places, wait, keep } from "./lib.mjs";
const b = await launch(), only = process.argv[2];
const cases = [];
const it = (name, f) => { if (!only || name.includes(only)) cases.push([name, f]); };
const start = async (o = {}) => { const p = await open(b, { calm: true, clock: true, path: "/play?seed=7", ...o, settings: { view: "drawing", level: "easy", ...o.settings } }); await p.page.locator("#play-start").click(); return p; };
const press = async (page, kind = "Whole") => page.evaluate((k) => { const e = [...document.querySelectorAll('#play-table [role=button]')].find((x) => x.getAttribute("aria-label").startsWith(k) && x.getAttribute("aria-pressed") !== "true"); e?.dispatchEvent(new MouseEvent("click", { bubbles: true })); return e?.getAttribute("aria-label"); }, kind);
const sounds = (page) => page.evaluate(() => window.__snd.map((s) => ({ ...s })));
const brief = (s) => s && { t: s.durationS, ended: s.near.endedBy, L: `${s.near.leftHits}/${s.near.leftTotal}`, R: `${s.near.rightHits}/${s.near.rightTotal}`, rest: s.rest, h: [s.cues.hint1, s.cues.hint2], ev: s.near.events.map((e) => e.t + e.r[0]).join(" "), at: s.startedAt };
const over = async (page) => { for (let i = 0; i < 12 && (await state(page)).stage === "task"; i++) await page.clock.runFor(500); await page.clock.runFor(3500); };

it("lesson learnt, then the page is left before the table comes", async () => {
  const { page, problems, close } = await start({ settings: { practice: true } });
  await page.clock.runFor(1000);
  await press(page);
  await page.clock.runFor(300);
  await page.evaluate(() => window.__hide());
  await page.clock.runFor(3000);
  await page.clock.fastForward(600_000);
  const away = await state(page);
  await page.evaluate(() => window.__show());
  await page.clock.runFor(300);
  const back = await state(page);
  await over(page);
  say("  away", JSON.stringify(away)); say("  back", JSON.stringify(back)); say("  later", JSON.stringify(await state(page)), JSON.stringify(brief(await record(page))), problems.join("|"));
  await close();
});
it("hidden for an hour in the middle", async () => {
  const { page, close } = await start();
  await page.clock.runFor(3000); await press(page); await page.clock.runFor(1000);
  await page.evaluate(() => window.__hide());
  await page.clock.fastForward(3_600_000);
  await page.evaluate(() => window.__show());
  await page.clock.runFor(200);
  say("  back", JSON.stringify(await state(page)));
  await page.locator("#play-resume").click(); await page.clock.runFor(1000);
  say("  on", JSON.stringify(await state(page)));
  await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.clock.runFor(3000);
  say("  record", JSON.stringify(brief(await record(page))));
  await close();
});
it("the lid closed: no word of it, the frames just stop for an hour", async () => {
  const { page, close } = await start();
  await page.clock.runFor(3000); await press(page); await page.clock.runFor(1000);
  await page.evaluate(() => { window.__frozen = true; });
  await page.clock.runFor(50);
  await page.clock.fastForward(3_600_000);
  await page.evaluate(() => { window.__frozen = false; window.__let(); });
  await page.clock.runFor(200);
  say("  back", JSON.stringify(await state(page)));
  await page.locator("#play-resume").click(); await page.clock.runFor(1000);
  await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.clock.runFor(3000);
  say("  record", JSON.stringify(brief(await record(page))));
  await close();
});
it("the lid closed for an hour and a lamp pressed before the first frame", async () => {
  const { page, close } = await start();
  await page.clock.runFor(3000); await press(page); await page.clock.runFor(1000);
  await page.evaluate(() => { window.__frozen = true; });
  await page.clock.runFor(50);
  await page.clock.fastForward(3_600_000);
  await press(page);
  await page.evaluate(() => { window.__frozen = false; window.__let(); });
  await page.clock.runFor(200);
  say("  back", JSON.stringify(await state(page)));
  if (await page.locator("#play-resume").count()) await page.locator("#play-resume").click();
  await page.clock.runFor(1000);
  if (await page.locator("#play-pause").count()) { await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); }
  await page.clock.runFor(4000);
  say("  record", JSON.stringify(brief(await record(page))));
  await close();
});
it("asleep in the first second of the round", async () => {
  const { page, close } = await start();
  await page.clock.runFor(500);
  await page.evaluate(() => { window.__frozen = true; });
  await page.clock.runFor(50);
  await page.clock.fastForward(3_600_000);
  await page.evaluate(() => { window.__frozen = false; window.__let(); });
  await page.clock.runFor(200);
  say("  back", JSON.stringify(await state(page)));
  await page.clock.runFor(4000);
  say("  later", JSON.stringify(await state(page)), "record", JSON.stringify(brief(await record(page))));
  await close();
});
it("paused for ten minutes, twice", async () => {
  const { page, close } = await start();
  await page.clock.runFor(3000); await press(page);
  for (let i = 0; i < 2; i++) { await page.locator("#play-pause").click(); await page.clock.runFor(20000); await page.clock.fastForward(580_000); await page.clock.runFor(100); await page.locator("#play-resume").click(); await page.clock.runFor(2000); }
  say("  on", JSON.stringify(await state(page)));
  await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.clock.runFor(3000);
  say("  record", JSON.stringify(brief(await record(page))));
  await close();
});
it("nobody presses anything", async () => {
  const { page, close } = await start({ settings: { aloud: true } });
  const log = [];
  let was = "";
  for (let i = 0; i < 200; i++) { await page.clock.runFor(500); const s = await state(page), n = `${s.stage}|${s.says}`; if (n !== was) { log.push(`${s.now}s ${n} h${s.h1}/${s.h2}`); was = n; } if (s.stage === "feel") break; }
  say("  " + log.join("\n    "));
  say("  record", JSON.stringify(brief(await record(page))));
  say("  sounds", JSON.stringify(await sounds(page)));
  await close();
});
it("the clock is put back a day, and over midnight", async () => {
  const { page, close } = await start({ clock: { time: new Date("2026-12-24T23:59:40+05:30") } });
  await page.clock.runFor(3000); await press(page); await page.clock.runFor(30000);
  await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.clock.runFor(3000);
  say("  record", JSON.stringify(brief(await record(page))));
  await close();
});
it("frames come once in 5 seconds", async () => {
  const { page, close } = await start();
  await page.clock.runFor(2000);
  const seen = [];
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { window.__frozen = true; }); await page.clock.runFor(4990); await page.evaluate(() => { window.__frozen = false; window.__let(); }); await page.clock.runFor(20); const s = await state(page); seen.push(s.paused + "@" + s.now); if (s.paused === "true") { await page.locator("#play-resume").click(); } }
  say("  ", seen.join(" "));
  await close();
});
it("the last one found, and the page is left at that moment", async () => {
  const { page, close } = await start();
  await page.clock.runFor(1000);
  for (let i = 0; i < 8; i++) { await press(page); await page.clock.runFor(700); }
  say("  found", JSON.stringify(await state(page)));
  await page.evaluate(() => window.__hide());
  await page.clock.fastForward(600_000);
  await page.evaluate(() => window.__show());
  await page.clock.runFor(3000);
  say("  back", JSON.stringify(await state(page)), JSON.stringify(brief(await record(page))));
  await close();
});
it("sound: the context is suspended for a while, as after a call, with two hints in it", async () => {
  const { page, close } = await start({ settings: { aloud: false } });
  await page.clock.runFor(1000);
  await page.evaluate(() => window.__ctx.forEach((c) => c.suspend()));
  // An iPhone lets nobody but a touch wake it: resume() from anywhere else waits.
  await page.evaluate(() => { const r = AudioContext.prototype.resume; window.__may = false; for (const c of window.__ctx) c.resume = () => (window.__may ? r.call(c) : new Promise(() => {})); });
  await page.clock.runFor(13000);
  const before = await sounds(page);
  await page.evaluate(() => { window.__may = true; });
  await press(page);
  await wait(3000);
  say("  before the touch", JSON.stringify(before)); say("  after", JSON.stringify(await sounds(page)));
  await close();
});
it("voice: the context is suspended while it reads, then a pause and on", async () => {
  const { page, close } = await start({ settings: { aloud: true } });
  await page.clock.runFor(300);
  await page.evaluate(() => { const r = AudioContext.prototype.resume; window.__may = false; for (const c of window.__ctx) { c.resume = () => (window.__may ? r.call(c) : new Promise(() => {})); void c.suspend(); } });
  await page.clock.runFor(13000);
  await page.locator("#play-pause").click(); await page.clock.runFor(1000);
  await page.locator("#play-resume").click(); await page.clock.runFor(8000);
  await page.evaluate(() => { window.__may = true; });
  await press(page);
  await wait(6000);
  say("  ", JSON.stringify(await sounds(page)));
  await close();
});
it("hidden for an hour, with the clock looked at", async () => {
  const { page, close } = await start();
  const clock = () => page.evaluate(() => [Math.round(performance.now()), Math.round(window.__t0.current), Date.now() % 1e8]);
  await page.clock.runFor(3000); const a = await clock();
  await page.evaluate(() => window.__hide()); const h = await clock();
  await page.clock.fastForward(3_600_000); const f = await clock();
  await page.evaluate(() => window.__show()); await page.clock.runFor(200);
  say("  ", JSON.stringify([a, h, f, await clock()]), JSON.stringify(await state(page)));
  await close();
});
it("lesson learnt, a call of 40 seconds comes at that moment", async () => {
  const { page, close } = await start({ settings: { practice: true } });
  await page.clock.runFor(1000); await press(page); await page.clock.runFor(300);
  await page.evaluate(() => window.__hide());
  await page.clock.runFor(3000); await page.clock.fastForward(37_000);
  await page.evaluate(() => window.__show()); await page.clock.runFor(300);
  say("  back", JSON.stringify(await state(page)));
  await press(page); await page.clock.runFor(300);
  await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await page.clock.runFor(3000);
  say("  record", JSON.stringify(brief(await record(page))), JSON.stringify(await sounds(page)));
  await close();
});
it("Fine, and the page is left at once; and left while the round is over", async () => {
  const { page, close } = await start({ settings: { aloud: false } });
  await page.clock.runFor(1000);
  for (let i = 0; i < 8; i++) { await press(page); await page.clock.runFor(700); }
  await page.clock.runFor(2500); await page.locator("#comfort-fine").click(); await page.clock.runFor(500);
  await page.locator("#play-again").click(); await page.clock.runFor(1500);
  for (let i = 0; i < 12; i++) { await press(page); await page.clock.runFor(500); }
  await page.clock.runFor(3000);
  say("  second", JSON.stringify(await state(page)));
  await page.locator("#comfort-fine").click();
  await page.evaluate(() => window.__hide());
  await page.clock.fastForward(1_200_000);
  await page.evaluate(() => window.__show()); await page.clock.runFor(300);
  say("  third", JSON.stringify(await state(page)));
  await close();
});
for (const [name, f] of cases) { say("# " + name); try { await f(); } catch (e) { say("  FAILED", String(e).slice(0, 400)); } }
await b.close();
