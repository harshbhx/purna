// A foldable that's opened and closed in the middle of things.
import { back, chrome, front, picture, say, screen, shell, Tab, title, wait } from "./phone.mjs";
import { covered, size } from "./checks.mjs";
import { begin, finish, lamps, search, until, where } from "./player.mjs";
const state = async (n) => { shell(`cmd device_state state ${n}`); await wait(4000); };
const OPEN = 2, SHUT = 0;
shell("wm size 1104x920; wm density 210"); await wait(1500);
await state(SHUT); say("shut:", screen(), shell("wm size; wm density").replace(/\n/g, " ")); shell("wm size 540x1046; wm density 210"); await wait(1500);
chrome("/play", { fresh: true }); await wait(12000);
const t = await Tab.open(); await until(t, (w) => w.stage === "intro");
const look = async (what) => { await wait(1200); picture(what); const bad = await t.run(covered).catch((e) => String(e)); const s = await t.run(size); say(what, [s.w, s.h], await where(t), bad.length ? bad : "nothing covered", "history", await t.run(() => history.length)); };
await look("shut-first");
for (const [n, name] of [[OPEN, "open"], [SHUT, "shut"]]) { await state(n); if (n === OPEN) shell("wm size 1104x920; wm density 210"); await look(`first-${name}`); }
title("In a round"); await begin(t); await search(t, { most: 3 }); await look("round-shut");
await state(OPEN); await look("round-opened"); say("lamps to press now", (await t.run(lamps)).length); await search(t, { most: 2 }); await look("round-opened-more");
await state(SHUT); await look("round-shut-again"); await search(t, { most: 1 });
await t.tap("#play-pause"); await wait(700); await state(OPEN); await look("pause-opened"); await state(SHUT);
await t.tap("#play-finish"); await until(t, (w) => w.stage === "feel"); await wait(700); await look("question-shut"); await state(OPEN); await look("question-opened");
await t.tap("#comfort-fine"); await wait(2500); await look("flower-opened"); await t.tap("#save-open"); await wait(900); await t.tap("#save input:not([type=checkbox])"); await wait(1500); shell("input text Papa"); await wait(500);
await state(SHUT); say("the name after shutting:", await t.run(() => document.querySelector("#save input:not([type=checkbox])")?.value)); await look("save-shut");
process.exit(0);
