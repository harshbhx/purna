// Every setting with every other one: a machine deals them, somebody plays the round to its end, and the record has to say what was
// asked for and what was done. The server's own validator reads it too.
import { launch, open, say, state, add, keep, wait, OUT } from "./lib.mjs";
import { validateSession, PRESETS, yawFor } from "./core.mjs";
const part = Number(process.env.PART ?? 0), minutes = Number(process.env.MINUTES ?? 9), stopAt = Date.now() + minutes * 60000;
let seed = Number(process.env.SEED ?? 1) * 1000 + part;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = (a) => a[Math.floor(rnd() * a.length)], chance = (p) => rnd() < p;
const b = await launch();
const CH = { level: ["auto", "easy", "standard", "hard", "dense"], side: ["L", "R"], theme: ["lamps", "flowers", "cups", "apples", "biscuits"], view: ["drawing", "drawing", "table"], practice: [true, false], bisect: [false, false, true], dwell: [true, false], large: [true, false],
  follow: ["off", "off", "off", "L", "R"], cueMode: ["both", "sound", "light"], adaptive: [true, false], alertTone: [true, false], bellVolume: ["soft", "normal", "loud"], hand: ["L", "R", "either"], simple: [true, false], aloud: [true, false], neglect: ["off", "off", "mild", "strong"] };
const SCREENS = [[390, 844], [1280, 720], [320, 568], [844, 390], [768, 1024]];
let rounds = 0, bad = 0;
const kinds = {};
while (Date.now() < stopAt) {
  const set = Object.fromEntries(Object.entries(CH).map(([k, v]) => [k, pick(v)])), check = chance(0.12), [w, h] = pick(SCREENS), log = [], wrong = [];
  const { neglect, ...kept } = set;
  let p;
  try {
    p = await open(b, { w, h, calm: true, clock: true, settings: kept, path: check ? "/play?check" : "/play" });
    const { page, problems } = p, run = (ms) => page.clock.runFor(ms);
    if (neglect !== "off" && !check) {                       // only ever by hand: it isn't kept
      await page.locator("#play-settings").click();
      await page.locator(`input[name=play-neglect][value=${neglect}]`).check({ force: true });
      await page.locator("#settings-done").click();
      await run(300);
    }
    const n = chance(0.35) ? 2 : 1;
    for (let r = 0; r < n; r++) {
      if (r) { await page.locator("#play-again").click(); } else await page.locator("#play-start").click();
      await run(300);
      // The things to follow come first where they're on.
      for (let k = 0; k < 40 && !(await page.locator("[data-stage]").count()); k++) { const go = page.locator("button:visible"); if (k % 8 === 7 && await go.count()) await go.last().click().catch(() => {}); await run(1500); }
      let st = await state(page);
      if (st.stage === "practice") {
        for (let k = 0; k < 30 && st.stage === "practice"; k++) {
          if (chance(0.3)) await page.evaluate(() => { const e = document.querySelector("#play-table"); e.focus(); });
          await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await run(900); st = await state(page);
        }
      }
      if (st.stage !== "task") { wrong.push(`not in a round but at ${st.stage}`); break; }
      let t = 0, paused = 0, pauses = 0, turned = 0; const heard0 = (await page.evaluate(() => window.__snd.length));
      if (st.phase === "bisect") { for (let i = 0; i < 5; i++) { if (chance(0.8)) { await page.locator("#play-table").focus(); for (let k = 0; k < Math.floor(rnd() * 6); k++) await page.keyboard.press(pick(["ArrowLeft", "ArrowRight"])); await page.keyboard.press("Enter"); await run(400); } } if (chance(0.5)) await run(3000); st = await state(page); if (st.phase === "bisect") { await page.locator("#bisect-skip").click(); await run(200); } }
      const style = pick(["all", "all", "easySide", "slow", "nothing", "few", "wild"]);
      for (let step = 0; step < 160; step++) {
        st = await state(page);
        if (st.stage !== "task") break;
        if (st.paused === "true") { await page.locator("#play-resume").click(); continue; }
        const did = await page.evaluate(({ style, side, dice }) => {
          const e = window.__engine.current, items = e.items("near"), lit = new Set(e.litIds("near")), tbl = document.querySelector("#play-table");
          const want = items.filter((i) => i.kind === "whole" && !lit.has(i.id) && (style !== "easySide" || i.side !== side));
          let it = null;
          if (style === "wild" || (dice < 0.12 && style !== "nothing")) it = items[Math.floor(dice * 997) % items.length]; else if (style !== "nothing" && !(style === "few" && lit.size > 2)) it = want[0];
          return it ? { id: it.id, x: it.x, kind: it.kind, was: lit.has(it.id) } : null;
        }, { style, side: check ? kept.side : kept.side, dice: rnd() });
        if (did) {
          // Look there, then press it: on the drawing it's a button of its own, on the live table with the keyboard.
          await page.evaluate((x) => { const p = window.__table?.current; }, did.x);
          await page.locator("#play-table").focus();
          const cx = () => page.evaluate(() => Number(document.querySelector("#play-table").dataset.yaw));
          for (let k = 0; k < 14; k++) { const yaw = await cx(), at = -65 * Math.tan(yaw * Math.PI / 180); if (Math.abs(at - did.x) < 14) break; await page.keyboard.press(did.x < at ? "ArrowLeft" : "ArrowRight"); await run(30); turned++; }
          if (set.view === "drawing" && await page.locator(`#play-table [role=button]`).count()) await page.evaluate((id) => { const e = window.__engine.current, i = e.items("near").findIndex((x) => x.id === id); const g = document.querySelectorAll("#play-table [role=button]")[i]; g?.dispatchEvent(new MouseEvent("click", { bubbles: true })); }, did.id);
          else { for (let k = 0; k < 45; k++) { await page.keyboard.press("ArrowDown"); if (await page.evaluate((id) => window.__table?.current?.selected === id, did.id)) { await page.keyboard.press("Enter"); break; } } }
        }
        await run(style === "slow" ? 200 + rnd() * 9000 : 200 + rnd() * 1500);
        if (style === "nothing" && step > 70) break;
        if (style === "few" && step > 60) break;
        if (chance(0.03)) { await page.locator("#play-pause").click({ timeout: 2000 }).catch(() => {}); await run(200); st = await state(page); if (st.paused === "true") { pauses++; const ms = 500 + rnd() * 60000; await run(ms); paused += ms / 1000 + 0.2; await page.locator("#play-resume").click(); } }
      }
      st = await state(page);
      if (st.stage === "task") {
        const seen = await page.evaluate(() => window.__engine.current.litIds("near").length);
        if (check) await page.locator("#play-done").click().catch(() => {}); else { await page.locator("#play-pause").click({ timeout: 3000 }).catch(() => {}); await page.locator("#play-finish").click({ timeout: 3000 }).catch(() => {}); pauses++; }
      }
      for (let k = 0; k < 12 && (await state(page)).stage === "task"; k++) await run(500);
      await run(800);
      const felt = pick(["fine", "fine", "fine", "tired", "dizzy"]);
      const inside = await page.evaluate(() => { const e = window.__engine.current; return { items: e.items("near").length, lit: e.litIds("near").length, h1: e.hint1Count, h2: e.hint2Count, s: e.settings }; });
      if ((await state(page)).stage !== "feel") wrong.push(`after the round: ${(await state(page)).stage}`);
      else { await page.locator(`#comfort-${felt}`).click(); await run(500); if (felt === "dizzy") { await page.locator("#play-see").click(); await run(300); } }
      const rec = await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]")[0] ?? null);
      if (!rec) { wrong.push("no record"); break; }
      const s = rec.settings, is = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) wrong.push(`${what}: ${JSON.stringify(a)}, asked for ${JSON.stringify(b)}`); };
      is("side", s.side, kept.side); is("large", s.large, kept.large); is("cueMode", s.cueMode, kept.cueMode); is("bell", s.bellVolume, kept.bellVolume); is("hand", s.hand, kept.hand); is("feedback", s.feedback, kept.simple ? "simple" : "replay"); is("input", s.input, kept.dwell ? "dwell" : "pinch");
      is("theme", s.theme, check ? "lamps" : kept.theme); is("bisect", s.bisect, check ? false : kept.bisect); is("adaptive", s.adaptiveDelay, check ? false : kept.adaptive); is("alert", s.alertTone, check ? false : kept.alertTone);
      if (check) { if (!s.check) wrong.push("not a check"); is("preset", s.preset, "dense"); is("hints", [rec.cues.hint1, rec.cues.hint2], [0, 0]); } else if (kept.level !== "auto") is("preset", s.preset, kept.level);
      is("how it felt", rec.comfort, felt);
      is("things", rec.near.items.length, PRESETS[s.preset].near * 2);
      is("lit", rec.near.leftHits + rec.near.rightHits, inside.lit);
      if (rec.drift && !(kept.follow !== "off")) wrong.push("a warm-up nobody had");
      const snd = (await page.evaluate(() => window.__snd)).slice(heard0), bells = snd.filter((x) => x.d === 1.8);
      if (kept.cueMode === "light" && bells.length) wrong.push(`${bells.length} bells with the light alone`);
      if (check && bells.length) wrong.push("a bell in a check");
      const want = kept.side === "R" ? 1 : -1, off = bells.filter((x) => x.pan !== want && x.pan !== 0);
      if (off.length) wrong.push(`bell from ${JSON.stringify(off.map((x) => x.pan))}, side ${kept.side}`);
      if (!check && kept.cueMode !== "light" && bells.length !== rec.cues.hint1 + (kept.cueMode === "sound" ? rec.cues.hint2 : 0)) wrong.push(`${bells.length} bells for ${rec.cues.hint1}+${rec.cues.hint2} hints (${kept.cueMode})`);
      if (!kept.aloud && snd.some((x) => ![1.8, 0.4, 0.08].includes(x.d))) wrong.push("a voice with the voice off");
      try { validateSession(rec); } catch (e) { wrong.push("the server says no: " + e.message); }
      const r1 = await page.evaluate(async (s) => { const r = await fetch("/api/v1/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ deviceId: Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join(""), session: s }) }); return r.status + (r.ok ? "" : " " + (await r.text()).slice(0, 200)); }, rec);
      if (!/^(201|429)/.test(r1)) wrong.push("sending it: " + r1);
      rounds++;
      for (const [k, v] of Object.entries({ ...set, check, style, felt })) kinds[`${k}=${v}`] = (kinds[`${k}=${v}`] ?? 0) + 1;
      if (felt === "dizzy") break;
    }
    if (problems.length) wrong.push("console: " + [...new Set(problems)].join(" || "));
    const err = await page.evaluate(() => window.__err); if (err.length) wrong.push("errors: " + err.join(" || "));
  } catch (e) { wrong.push("STUCK " + String(e).slice(0, 500)); try { await p?.page.screenshot({ path: `${OUT}/stuck-${part}-${rounds}.jpg`, type: "jpeg", quality: 50 }); } catch { /* gone */ } }
  if (wrong.length) { bad++; add("wrong.jsonl", { set, check, w, h, wrong }); if (bad < 60) say(JSON.stringify(wrong), JSON.stringify({ ...set, check, w, h })); }
  await p?.close().catch(() => {});
}
say(`part ${part}: ${rounds} rounds, ${bad} with something wrong`);
keep(`kinds-${part}.json`, kinds);
await b.close();
