// The first time ever, by finger: Start, the lesson, a round, what only Safari does to it, the question, the flower, the name, the page.
import { Phone, play, say, wait, SITE } from "./phone.mjs";
import { heard, listen, wrong } from "./ears.mjs";
const p = await new Phone().join(), at = (x, y) => [x + p.off[0], y + p.off[1]], zoom = async (what) => { const z = await p.run(() => [visualViewport.scale, Math.round(visualViewport.offsetTop), scrollY]); say(what, "zoom", z); if (z[0] !== 1) await p.shot("zoomed"); return z[0]; };
await p.go("/play"); await p.run(() => { localStorage.clear(); sessionStorage.clear(); }); await p.go("/play"); await wait(2500); await listen(p); await p.where(); say(await p.state()); await p.shot("first"); say("wrong:", await wrong(p));
await p.press(/^Start$/, { type: /Button/ }); await wait(1500); await p.where(); await p.shot("lesson");
for (let i = 0; i < 5 && (await p.state()).stage === "practice"; i++) { const w = (await p.lamps())?.find((x) => x.kind === "whole"); if (!w) break; await p.tap(...at(w.x, w.y)); await wait(2600); }
say("round", await p.state()); await p.shot("round");
say("found", await play(p, 2), await heard(p));
// Twice quickly on the table, the words, an arrow; two fingers on the table and on an arrow; a long press.
await p.twice(...at(200, 330)); await wait(500); await zoom("twice on the table");
await p.twice(...at(200, 690)); await wait(500); await zoom("twice between the arrows");
const L = await p.run(() => { const b = document.getElementById("look-left").getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
await p.twice(...at(...L)); await wait(500); await zoom("twice on the left arrow"); say(await p.state());
await p.pinch(...at(200, 360), 30, 130); await wait(700); await zoom("two fingers on the table");
await p.pinch(...at(200, L[1]), 40, 150); await wait(700); await zoom("two fingers by the arrows");
const l = (await p.lamps())?.find((x) => x.kind === "whole" && !x.lit); if (l) { const before = await p.state(); await p.tap(...at(l.x, l.y), 1500); await wait(500); say("held on a lamp for 1.5 s", before.lit, "->", (await p.state()).lit, await p.run(() => String(getSelection()).slice(0, 60))); await p.shot("held"); }
say(await p.state(), await heard(p));
await p.on("#play-pause"); await wait(900); say("paused", await p.state()); await p.shot("paused"); say("wrong:", await wrong(p)); await p.twice(...at(200, 250)); await wait(500); await zoom("twice on the words of the pause");
await p.on("#play-finish"); await wait(1800); say(await p.state()); await p.shot("feel"); await p.press(/^Fine/, { type: /Button/ }); await wait(2500); await p.shot("flower"); say(await p.state(), "wrong:", await wrong(p));
await p.press(/^Keep this (flower|round)$/, { type: /Button/ }); await wait(1500); say(await p.state()); await p.shot("card");
await p.on("#save-name"); await wait(2000); await p.shot("keyboard");
const seen = () => p.run(() => { const r = (s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && [Math.round(b.top), Math.round(b.bottom)]; }; return { name: r("#save-name"), go: r("#save-go"), seen: [Math.round(visualViewport.offsetTop), Math.round(visualViewport.offsetTop + visualViewport.height)], zoom: visualViewport.scale, focus: document.activeElement.id, letters: getComputedStyle(document.getElementById("save-name")).fontSize }; });
say("keyboard", await seen()); await p.native(); await p.mobile("keys", { keys: ["D", "a", "d"] }).catch((e) => say("keys:", String(e).slice(0, 200))); await wait(800); await p.shot("typed"); say(await seen(), await p.run(() => document.getElementById("save-name").value));
for (const w of p.words(await p.tree(), 90).filter((x) => /Save|Dad|Done|return|go|Keep/i.test(x))) say("  ", w);
await p.press(/^Save$/, { type: /Button/ }); await wait(4000); await p.shot("saved"); say(await p.run(() => ({ says: document.getElementById("save")?.innerText, key: (localStorage.getItem("purna.familyKey") || "").length })), await heard(p));
await p.on("#save a"); await wait(4500); await p.web(/\/family/).catch((e) => say(String(e).slice(0, 200))); p.off = null; await p.where(); await p.shot("family"); say(await p.state(), "wrong:", await wrong(p));
