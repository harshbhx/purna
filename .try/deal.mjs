// Every setting with every other one, fast: the page's clock is ours, somebody plays inside the page, and every record is held
// against what was asked for and what was done.
import { launch, open, say, add, keep, wait, OUT } from "./lib.mjs";
import { readFileSync } from "node:fs";
import { validateSession, PRESETS, yawFor } from "./core.mjs";
const part = Number(process.env.PART ?? 0), minutes = Number(process.env.MINUTES ?? 9), stopAt = Date.now() + minutes * 60000, FRAME = Number(process.env.FRAME ?? 100);
let seed = (Number(process.env.SEED ?? 1) * 7919 + part * 104729) >>> 0;
const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (a) => a[Math.floor(rnd() * a.length)], chance = (p) => rnd() < p;
const CH = { level: ["auto", "easy", "standard", "hard", "dense"], side: ["L", "R"], theme: ["lamps", "flowers", "cups", "apples", "biscuits"], view: ["drawing", "table"], practice: [true, false], bisect: [false, false, true], dwell: [true, false], large: [true, false],
  follow: ["off", "off", "off", "L", "R"], cueMode: ["both", "sound", "light"], adaptive: [true, false], alertTone: [true, false], bellVolume: ["soft", "normal", "loud"], hand: ["L", "R", "either"], simple: [true, false], aloud: [true, false], neglect: ["off", "off", "off", "mild", "strong"] };
const SCREENS = [[390, 844], [1280, 720], [320, 568], [844, 390], [768, 1024], [280, 653], [320, 256]];

/** Plays in the page, on the page's own clock. */
function player(cfg) {
  let s = cfg.seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const log = (window.__log = { rounds: [], odd: [], done: false, at: "", walk: [] });
  let r = null, idle = 0;
  const $ = (q) => document.querySelector(q), id = (x) => document.getElementById(x), tbl = () => id("play-table"), eng = () => window.__engine?.current, T = () => (performance.now() - window.__t0.current) / 1000;
  const key = (k, el = tbl()) => { if (document.activeElement !== el) el.focus({ preventScroll: true }); return el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); };
  HTMLCanvasElement.prototype.setPointerCapture = () => {};
  const place = (it) => { const sc = window.__scene, cv = $("#play-table canvas"); if (!sc || !cv) return null; const b = cv.getBoundingClientRect(), m = sc.cam.vp, h = it.sizeCm * 0.2, w = m[3] * it.x + m[7] * h + m[11] * it.u + m[15]; return { x: ((m[0] * it.x + m[4] * h + m[8] * it.u + m[12]) / w + 1) / 2 * b.width + b.left, y: (1 - (m[1] * it.x + m[5] * h + m[9] * it.u + m[13]) / w) / 2 * b.height + b.top, cv }; };
  const next = (ms) => setTimeout(step, ms);
  const stageNow = () => $("[data-stage]")?.dataset.stage;
  function fresh() { const e = eng(); r = { began: performance.now(), pausedMs: 0, pauses: 0, presses: [], sounds0: window.__snd.length, end: null, e, last: 0, bis: 0, cx0: 0 }; }
  function press(it) {
    const e = eng(), lit = e.litIds("near").includes(it.id), was = r.presses.some((p) => p.id === it.id && p.r !== "ignored");
    const expect = it.kind === "whole" ? (lit ? "revisit" : "lit") : was ? "revisit" : "chipped", t = T(), before = e.report("x", "x").near.events.length;
    let how = "";
    if (tbl().dataset.view === "drawing") { const i = e.items("near").indexOf(it), g = document.querySelectorAll("#play-table [role=button]")[i]; how = "button"; if (rnd() < 0.5) g.dispatchEvent(new MouseEvent("click", { bubbles: true })); else { g.focus(); g.dispatchEvent(new KeyboardEvent("keydown", { key: rnd() < 0.5 ? "Enter" : " ", bubbles: true, cancelable: true })); } }
    else {
      const p = place(it);
      if (!p || document.elementFromPoint(p.x, p.y) !== p.cv || rnd() < 0.3) { how = "keys"; let ok = false; for (let k = 0; k < 90; k++) { key(k > 45 ? "ArrowUp" : "ArrowDown"); if (window.__sel === it.id) { ok = true; break; } if (k > 0 && k % 45 === 0) break; } return { how, later: it }; }
      how = "finger";
      const o = { pointerId: 7, button: 0, clientX: p.x, clientY: p.y, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true };
      p.cv.dispatchEvent(new PointerEvent("pointerdown", o)); p.cv.dispatchEvent(new PointerEvent("pointerup", o));
    }
    const ev = e.report("x", "x").near.events;
    if (ev.length === before + 1) { const got = ev[ev.length - 1]; r.presses.push({ t, id: got.id, r: got.r }); if (got.id !== it.id) log.odd.push(`${how}: pressed ${it.id} (${it.kind} ${it.x.toFixed(1)},${it.u.toFixed(1)}) and got ${got.id} ${got.r}`); else if (got.r !== expect) log.odd.push(`${how}: ${it.id} came to ${got.r}, not ${expect}`); }
    else log.odd.push(`${how}: pressed ${it.id} (${it.kind} ${it.x.toFixed(1)},${it.u.toFixed(1)}) at ${t.toFixed(1)} s and ${ev.length - before} came of it; says "${id("play-says")?.textContent}" view ${tbl().dataset.yaw}`);
    return { how };
  }
  const click = (e) => { log.walk.push(`${(performance.now() / 1000).toFixed(1)}:${stageNow()}:${e.id || e.textContent.trim().slice(0, 14)}`); e.click(); };
  function step() {
    const at = stageNow();
    if (at !== log.at) log.walk.push(`${(performance.now() / 1000).toFixed(1)}=${at}`);
    log.at = at ?? "follow";
    if (!at || at === "follow") { const all = [...document.querySelectorAll("button")].filter((b) => b.offsetParent); idle++; if (idle > 3 && all.length) { idle = 0; click(all[Math.floor(rnd() * all.length)]); } return next(1200); }
    if (at === "intro" && (log.rounds.length || log.walk.some((x) => /follow/.test(x)))) { if (log.rounds.length) cfg.check = false; if (++idle > 40) { log.odd.push("always back on the first screen"); log.done = true; return; } click(id("play-start")); return next(400); }
    if (at === "intro") { idle++; if (idle > 20) { log.odd.push("still on the first screen"); log.done = true; return; } return next(300); }
    if (at === "practice") {
      idle++;
      if (idle > 60) { log.odd.push("the lesson doesn't end"); log.done = true; return; }
      if (rnd() < 0.05 && id("play-skip")) { id("play-skip").click(); return next(300); }
      if (tbl().dataset.view === "drawing") { const g = [...document.querySelectorAll("#play-table [role=button]")]; g[Math.floor(rnd() * g.length)]?.dispatchEvent(new MouseEvent("click", { bubbles: true })); } else { key("ArrowDown"); setTimeout(() => key("Enter"), 150); }
      return next(700);
    }
    if (at === "task") {
      idle = 0;
      const e = eng(), now = performance.now();
      if (!r || r.e !== e) fresh();
      if (e.phase === "replay" || e.phase === "report") { if (r.end === null) r.end = now; return next(300); }
      if (tbl().dataset.paused === "true") { id("play-resume").click(); return next(200); }
      if (tbl().dataset.phase === "bisect") {
        r.bis++;
        if (r.bis > 12) { id("bisect-skip")?.click(); return next(300); }
        for (let k = 0; k < 5; k++) key(rnd() < 0.5 ? "ArrowLeft" : "ArrowRight"); key("Enter");
        if (rnd() < 0.1) id("bisect-undo")?.click();
        return next(700);
      }
      if (tbl().dataset.view === "table" && $("#play-table canvas")?.dataset.drawn === undefined) { r.unseen = (r.unseen ?? 0) + 1; return next(100); }
      const items = e.items("near"), lit = new Set(e.litIds("near")), want = items.filter((i) => i.kind === "whole" && !lit.has(i.id) && (cfg.style !== "easySide" || i.side !== cfg.side));
      const cx = -65 * Math.tan(Number(tbl().dataset.yaw) * Math.PI / 180);
      let it = null;
      if (cfg.style === "wild" || (rnd() < 0.12 && cfg.style !== "nothing")) it = items[Math.floor(rnd() * items.length)]; else if (cfg.style !== "nothing" && !(cfg.style === "few" && lit.size > 2)) it = want.sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
      if (T() > cfg.stop || (!it && cfg.style !== "nothing" && !want.length && cfg.style === "easySide" && T() > 40)) {
        if (cfg.check) id("play-done")?.click(); else if (id("play-enough")) id("play-enough").click(); else { id("play-pause")?.click(); r.pauses++; return setTimeout(() => { id("play-finish")?.click(); r.end = performance.now(); r.pausedMs += 200; next(300); }, 200); }
        r.end = now; return next(300);
      }
      if (rnd() < cfg.rest) { const ms = 300 + rnd() * 40000; id("play-pause").click(); r.pauses++; r.pausedMs += ms; return setTimeout(() => { id("play-resume")?.click(); next(150); }, ms); }
      if (it) {
        if (Math.abs(it.x - cx) > 15) { if (rnd() < 0.5) key(it.x < cx ? "ArrowLeft" : "ArrowRight"); else id(it.x < cx ? "look-left" : "look-right").click(); return next(250); }
        const did = press(it);
        if (did.later) {
          // With the keyboard: Down until its ring is on it, one at a time, as the page draws it; then Enter.
          let n = 0;
          const walk = () => {
            const sel = window.__table?.current?.selected;
            if (stageNow() !== "task" || tbl().dataset.paused === "true" || eng().phase !== "near") return next(100);
            if (sel === it.id) { const b = eng().report("x", "x").near.events.length, t = T(); key("Enter"); const ev = eng().report("x", "x").near.events; if (ev.length === b + 1) { r.presses.push({ t, id: ev[b].id, r: ev[b].r }); if (ev[b].id !== it.id) log.odd.push(`keys: chose ${it.id}, got ${ev[b].id}`); } else log.odd.push(`keys: Enter on ${it.id} and ${ev.length - b} came of it`); return next(cfg.pace * rnd() * 2 + 150); }
            if (++n > 45) { log.odd.push(`keys: never got to ${it.id} (${it.x.toFixed(1)}, ${it.u.toFixed(1)}) at ${cx.toFixed(1)}`); return next(200); }
            key("ArrowDown"); setTimeout(walk, 110);
          };
          return setTimeout(walk, 10);
        }
      }
      return next(150 + cfg.pace * rnd() * 2);
    }
    if (at === "feel") {
      if (!r) { log.odd.push("a question without a round"); log.done = true; return; }
      if (idle++ < 2) return next(400);
      idle = 0;
      const felt = cfg.felt[log.rounds.length] ?? "fine", e = r.e;
      if (r.end === null) { r.end = performance.now(); r.loose = true; }
      const inside = { lit: e.litIds("near").length, items: e.items("near").length, h: [e.hint1Count, e.hint2Count], seed: e.settings.seed };
      const between = id("feel-found")?.textContent ?? null, goes = !!id("fine-next");
      const rec0 = JSON.parse(sessionStorage.getItem("purna.played") ?? "[]")[0];
      id(`comfort-${felt}`).click();
      const { e: _e, ...mine } = r;
      log.rounds.push({ ...mine, inside, felt, between, goes, sounds: window.__snd.slice(r.sounds0), before: rec0 });
      r = null;
      return setTimeout(() => {
        const rec = JSON.parse(sessionStorage.getItem("purna.played") ?? "[]").find((x) => x.sessionId === rec0?.sessionId), last = log.rounds[log.rounds.length - 1];
        last.rec = rec;
        if (felt === "dizzy") { id("play-see")?.click(); }
        setTimeout(() => { last.after = stageNow(); last.h = id("result-h")?.textContent ?? null; next(50); }, 200);
      }, 200);
    }
    if (at === "result") {
      if (log.rounds.length >= cfg.rounds || !id("play-again")) { log.done = true; return; }
      id("play-again").click(); idle = 0;
      return next(300);
    }
    next(300);
  }
  next(50);
}

let rounds = 0, bad = 0, pages = 0, spent = 0;
const kinds = {}, browser = await launch(), KEY = "K".repeat(43);
const again = process.env.REPLAY ? readFileSync(process.env.REPLAY, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : null;
while (again ? again.length : Date.now() < stopAt) {
  const back = again?.shift();
  let set = Object.fromEntries(Object.entries(CH).map(([k, v]) => [k, pick(v)])), check = chance(0.12), [w, h] = pick(SCREENS), wrong = []; if (back) ({ set, check, w, h } = back);
  const { neglect, ...kept } = set;
  let plan = !check && chance(0.25) ? { preset: pick(["easy", "standard", "hard", "dense", "challenge"]), hintDelayS: pick([4, 6, 10]), setAt: "2026-12-20T10:00:00.000Z", side: pick(["L", "R"]), cueMode: pick(["both", "sound", "light"]), adaptiveDelay: pick([true, false]), bellVolume: pick(["soft", "normal", "loud"]), feedback: pick(["replay", "simple"]), ...(chance(0.3) ? { check: true } : {}), ...(chance(0.3) ? { stands: true } : {}) } : null;
  if (plan?.check) delete plan.stands;
  if (back) plan = back.plan;
  const checking = check || !!plan?.check, side = plan ? plan.side : kept.side;
  let cfg = { seed: Math.floor(rnd() * 1e9), style: pick(["all", "all", "all", "easySide", "nothing", "few", "wild"]), side, pace: pick([300, 900, 2500, 6000]), rest: pick([0, 0, 0.03]), stop: pick([15, 40, 70, 400]), rounds: pick([1, 2, 3]), check: checking, felt: Array.from({ length: 4 }, () => pick(["fine", "fine", "fine", "fine", "tired", "dizzy"])) };
  const t00 = Date.now(); let p; const calm = back ? back.calm : chance(0.4); if (back) cfg = back.cfg;
  try {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900, reducedMotion: calm ? "reduce" : "no-preference", serviceWorkers: "block" });
    if (plan) {
      await ctx.addInitScript((k) => localStorage.setItem("purna.familyKey", k), KEY);
      await ctx.route("**/api/v1/me", (r) => r.fulfill({ json: { patient: { name: "Nani" }, sessions: [], notes: [], shares: [], plan: plan.stands ? null : plan, standing: plan.stands ? plan : null, noticed: [] } }));
    }
    p = await open(browser, { context: ctx, own: { frame: FRAME }, calm, settings: kept, path: check ? "/play?check" : "/play" });
    const { page, problems } = p, run = (ms) => page.evaluate((ms) => window.__run(ms), ms);
    if (set.view === "table") for (let k = 0; k < 60 && !(await page.evaluate(() => !!window.__scene)); k++) { await wait(50); await run(200); }
    if (plan && !(await page.locator("#play-chosen").count())) { await wait(200); await run(1000); if (!(await page.locator("#play-chosen").count())) wrong.push("the plan isn't shown"); }
    if (neglect !== "off" && !checking) { await page.evaluate(() => document.querySelector("#play-settings").click()); await run(300); await page.evaluate((v) => document.querySelector(`input[name=play-neglect][value=${v}]`).click(), neglect); await page.evaluate(() => document.querySelector("#settings-done").click()); await run(400); }
    await page.evaluate(() => document.querySelector("#play-start").click());
    await page.evaluate(player, cfg);
    const done = await page.evaluate(async () => { for (let k = 0; k < 40 && !window.__log.done; k++) await window.__run(60000, () => window.__log.done); return window.__log.done; });
    const log = await page.evaluate(() => window.__log);
    if (again) { say("WALK", JSON.stringify(log.walk)); if (process.env.SHOT) await page.screenshot({ path: `${OUT}/replay-${pages}.jpg`, type: "jpeg", quality: 60 }); }
    if (!done) wrong.push(`never came to an end, at ${log.at}`);
    if (log.odd.length) wrong.push(...[...new Set(log.odd)].slice(0, 6));
    if (!log.rounds.length) wrong.push("no round");
    log.rounds.forEach((r, i) => {
      rounds++;
      const rec = r.rec, name = `round ${i + 1}: `;
      if (!rec) { wrong.push(name + "no record"); return; }
      const st = rec.settings, is = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) wrong.push(`${name}${what} is ${JSON.stringify(a)}, not ${JSON.stringify(b)}`); };
      const isCheck = checking && i === 0, planned = plan && (i === 0 || plan.stands) && !(plan.check && i > 0) ? plan : null, sideNow = planned ? planned.side : kept.side, cue = planned && !planned.check ? planned.cueMode : kept.cueMode;
      is("side", st.side, sideNow); is("large", st.large, kept.large); is("cueMode", st.cueMode, cue); is("hand", st.hand, kept.hand); is("input", st.input, kept.dwell ? "dwell" : "pinch");
      is("bell", st.bellVolume, planned && !planned.check ? planned.bellVolume : kept.bellVolume); is("feedback", st.feedback, planned ? planned.feedback : kept.simple ? "simple" : "replay");
      is("theme", st.theme, isCheck ? "lamps" : kept.theme); is("bisect", st.bisect, isCheck ? false : kept.bisect); is("adaptive", st.adaptiveDelay, isCheck ? false : planned ? planned.adaptiveDelay : kept.adaptive); is("alert", st.alertTone, isCheck ? false : kept.alertTone);
      is("check", !!st.check, isCheck);
      if (isCheck) { is("preset", st.preset, "dense"); is("hints", [rec.cues.hint1, rec.cues.hint2], [0, 0]); }
      else if (planned && !planned.eased && i === 0) { is("preset", st.preset, planned.preset); is("wait", st.hintDelayS, planned.preset === "challenge" ? Math.max(10, planned.hintDelayS) : planned.hintDelayS); }
      else if (!planned && kept.level !== "auto") is("preset", st.preset, kept.level);
      is("how it felt", rec.comfort, r.felt);
      is("things", rec.near.items.length, PRESETS[st.preset].near * 2); is("lit", rec.near.leftHits + rec.near.rightHits, r.inside.lit);
      const got = rec.near.events.map((e) => [e.id, e.r]), did = r.presses.map((p) => [p.id, p.r]);
      if (JSON.stringify(got) !== JSON.stringify(did)) wrong.push(`${name}${got.length} presses kept, ${did.length} made`);
      else rec.near.events.forEach((e, k) => { if (!st.bisect && Math.abs(e.t + (rec.rest?.pausedS ?? 0) - r.presses[k].t) > 60 && !rec.rest) wrong.push(`${name}press ${k} at ${e.t}, made at ${r.presses[k].t.toFixed(2)}`); });
      const lived = (r.end - r.began - r.pausedMs) / 1000;
      if (rec.durationS > lived + 0.6 || rec.durationS < lived - 0.6 - (rec.near.endedBy === "finish" ? 0 : cfg.pace * 2 / 1000 + (r.loose ? 5 : 0.6))) wrong.push(`${name}it says ${rec.durationS} s, and it was ${lived.toFixed(1)} s (${rec.near.endedBy}, rest ${JSON.stringify(rec.rest)})`);
      if ((rec.rest?.pauses ?? 0) !== r.pauses) wrong.push(`${name}${rec.rest?.pauses ?? 0} pauses kept, ${r.pauses} made`);
      const bells = r.sounds.filter((x) => x.d === 1.8), way = sideNow === "R" ? 1 : -1;
      if (cue === "light" && bells.length) wrong.push(`${name}${bells.length} bells with the light alone`);
      if (isCheck && bells.length) wrong.push(name + "a bell in a check");
      if (bells.some((x) => x.pan !== way && !(x.pan === 0 && st.alertTone))) wrong.push(`${name}bells from ${bells.map((x) => x.pan)}, side ${sideNow}`);
      if (!isCheck && cue !== "light") { const due = rec.cues.hint1 + (cue === "sound" ? rec.cues.hint2 : 0); if (bells.length !== due) wrong.push(`${name}${bells.length} bells for ${rec.cues.hint1}+${rec.cues.hint2} hints (${cue})`); }
      if (!kept.aloud && r.sounds.some((x) => ![1.8, 0.4, 0.08].includes(x.d))) wrong.push(name + "a voice with the voice off");
      const say1 = r.h ?? r.between ?? ""; if (rec.near.leftHits && rec.near.rightHits && rec.near.leftHits + rec.near.rightHits < rec.near.leftTotal + rec.near.rightTotal && st.feedback === "replay" && say1 && !(say1.includes(String(rec.near.leftHits)) && say1.includes(String(rec.near.rightHits)))) wrong.push(`${name}it says "${say1}" for ${rec.near.leftHits}/${rec.near.leftTotal} and ${rec.near.rightHits}/${rec.near.rightTotal}`);
      if (r.after && !["result", "task", "practice"].includes(r.after)) wrong.push(`${name}after "${r.felt}": ${r.after}`);
      try { validateSession(rec); } catch (e) { wrong.push(name + "the server says no: " + e.message); }
      for (const [k, v] of Object.entries({ ...set, check: isCheck, plan: !!planned, style: cfg.style, felt: r.felt })) kinds[`${k}=${v}`] = (kinds[`${k}=${v}`] ?? 0) + 1;
    });
    const err = await page.evaluate(() => window.__err); if (err.length) wrong.push("errors: " + [...new Set(err)].join(" || "));
    if (problems.length) wrong.push("console: " + [...new Set(problems)].join(" || ").slice(0, 600));
    await ctx.close();
  } catch (e) { wrong.push("STUCK " + String(e).slice(0, 400)); try { await p?.page.screenshot({ path: `${OUT}/stuck-${part}-${pages}.jpg`, type: "jpeg", quality: 50 }); await p?.ctx.close(); } catch { /* gone */ } }
  pages++;
  if (wrong.length) { bad++; add("wrong.jsonl", { set, plan, check, w, h, calm, cfg, wrong }); if (bad < 50) say(JSON.stringify(wrong), JSON.stringify({ ...set, plan, check, w, h, calm, cfg })); }
  spent += Date.now() - t00;
  if (pages % 10 === 0) say(`${Math.round(spent / pages)} ms a page,`, `${pages} pages, ${rounds} rounds, ${bad} with something wrong`);
}
say(`part ${part}: ${pages} pages, ${rounds} rounds, ${bad} pages with something wrong`);
keep(`kinds-${part}.json`, kinds);
await browser.close();
