// The first time ever: from the first touch to the saved page.
import { Phone, play, say, wait, SITE } from "./phone.mjs";
const p = await new Phone().join();
const errors = () => p.run(() => { if (!window.__bad) { window.__bad = []; addEventListener("error", (e) => window.__bad.push(String(e.message))); addEventListener("unhandledrejection", (e) => window.__bad.push(String(e.reason))); for (const k of ["error", "warn"]) { const f = console[k]; console[k] = (...a) => { window.__bad.push(k + ": " + a.join(" ").slice(0, 300)); f.apply(console, a); }; } const A = AudioContext.prototype, cb = A.createBufferSource; window.__heard = []; A.createBufferSource = function () { const s = cb.call(this), c = this; window.__ctx = c; const st = s.start; s.start = function (...a) { window.__heard.push([Math.round(performance.now()), c.state, +c.currentTime.toFixed(2), +(s.buffer ? s.buffer.duration : 0).toFixed(2)]); return st.apply(this, a); }; return s; }; } return { bad: window.__bad, heard: window.__heard, ctx: window.__ctx && [window.__ctx.state, window.__ctx.currentTime] }; });
await p.go("/play"); await wait(2500);
await errors(); await p.where(); say(await p.state());
await p.shot("start");
await p.press(/^Start$/, { type: /Button/ }); await wait(1500);
say("after Start", await p.state()); await p.shot("lesson");
await p.where();
for (let i = 0; i < 4 && (await p.state()).stage === "practice"; i++) {
  const l = await p.lamps(); say("lamps", l);
  const w = l?.find((x) => x.kind === "whole"); if (!w) break;
  await p.tap(w.x + p.off[0], w.y + p.off[1]); await wait(900); say("pressed", w.id, await p.state(), "page heard", await p.run(() => window.__down.slice(-1)));
  await wait(2200);
}
say("round", await p.state(), await errors()); await p.shot("round");
say("found", await play(p, 3)); await p.shot("round-3");
say(await p.state(), await errors());
await p.press(/^Pause/, { type: /Button/ }); await wait(900); say(await p.state()); await p.shot("paused");
for (const w of p.words(await p.tree())) say("  ", w);
await p.press(/^Go on/, { type: /Button/ }); await wait(700); say("on again", await p.state());
say("found", await play(p, 2));
await p.press(/^Pause/, { type: /Button/ }); await wait(700);
await p.on("#play-finish"); await wait(1800); say(await p.state()); await p.shot("feel");
await p.press(/^Fine/, { type: /Button/ }); await wait(2500); say(await p.state()); await p.shot("flower");
say(await p.run(() => ({ h: document.getElementById("result-h")?.innerText, now: document.getElementById("play-result")?.dataset.now, kept: !!document.getElementById("save-open"), at: document.getElementById("save-open")?.getBoundingClientRect().toJSON() })));
await p.press(/^Keep this flower$/, { type: /Button/ }); await wait(1500); await p.shot("save-card");
say(await p.state());
await p.press(/name/i, { type: /TextField/ }); await wait(1800); await p.shot("keyboard");
say("with the keyboard", await p.state(), await p.run(() => { const r = (s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && [Math.round(b.top), Math.round(b.bottom)]; }; return { name: r("#save-name"), go: r("#save-go"), vv: [visualViewport.offsetTop, visualViewport.height, visualViewport.scale], focus: document.activeElement.id, size: getComputedStyle(document.getElementById("save-name")).fontSize }; }));
await p.native(); await p.mobile("keys", { keys: ["D", "a", "d"] }).catch((e) => say("keys:", String(e).slice(0, 200))); await wait(700); await p.shot("typed");
for (const w of p.words(await p.tree())) say("  ", w);
await p.on("#save-go"); await wait(3500); await p.shot("saved"); say(await p.state(), await errors());
say(await p.run(() => ({ key: (localStorage.getItem("purna.familyKey") || "").length, keep: Object.keys(localStorage), says: document.getElementById("save")?.innerText })));
await p.press(/Open the family|family.s page|Open/i, { type: /Link|Button/ }); await wait(5000); await p.shot("family"); await p.web(/\/family/); say(await p.state());
