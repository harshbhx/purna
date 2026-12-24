// What comes in between: home and back, another app, a call, the screen going off, no internet in the middle of Saving, the battery saver.
import { back, chrome, emu, front, home, link, nodes, picture, press, say, shell, Tab, title, wait, words } from "./phone.mjs";
import { begin, finish, lamps, pids, search, touch, until, where } from "./player.mjs";
const sound = (t) => t.run(() => (window.__ctx ?? []).map((c) => c.state));
const listen = (t) => t.ask("Page.addScriptToEvaluateOnNewDocument", { source: "window.__ctx=[];{const A=AudioContext;window.AudioContext=class extends A{constructor(...a){super(...a);window.__ctx.push(this)}}}" });
const chromeAgain = async () => { shell("am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.MAIN -c android.intent.category.LAUNCHER"); await wait(2500); };
chrome("/play", { fresh: true }); await wait(8000);
let t = await Tab.open(); await listen(t); await t.ask("Page.reload"); await wait(4000); await until(t, (w) => w.stage === "intro"); await wait(1000);
say(await begin(t)); await search(t, { most: 3 }); say("sound", await sound(t));

title("Home, and back after 20 s"); home(); await wait(20000); await chromeAgain(); say(await where(t), "sound", await sound(t)); picture("home-back"); await t.tap("#play-resume"); await wait(900); say(await where(t));
title("A call that rings, is answered, and ends");
say(emu("gsm", "call", "5550123")); await wait(4000); picture("ringing"); say("ringing: in front", front(), await where(t).catch(() => "asleep"), "sound", await sound(t).catch(() => "?")); for (const w of words().slice(0, 14)) say("   ", w);
await search(t, { most: 1 }); say("a lamp pressed while it rings:", await where(t));
say(emu("gsm", "accept", "5550123")); await wait(4000); picture("in-call"); say("answered: in front", front()); await chromeAgain(); say("back in Chrome during the call:", await where(t), "sound", await sound(t)); if ((await where(t)).paused === "true") await t.tap("#play-resume"); await search(t, { most: 1 }); say("sound", await sound(t));
say(emu("gsm", "cancel", "5550123")); await wait(3000); say("hung up: in front", front(), await where(t), "sound", await sound(t)); picture("after-call"); if ((await where(t)).paused === "true") await t.tap("#play-resume"); await search(t, { most: 1 }); await wait(500); say("then", await where(t), "sound", await sound(t));

title("The screen goes off, and on again after 15 s");
shell("input keyevent 26"); await wait(15000); shell("input keyevent 224"); await wait(1500); shell("wm dismiss-keyguard"); await wait(2500); say("in front", front(), await where(t), "sound", await sound(t)); picture("screen-on");
if ((await where(t)).paused === "true") await t.tap("#play-resume"); await search(t, { most: 1 });

title("The battery saver"); shell("dumpsys battery unplug; settings put global low_power 1"); await wait(3000); say(await where(t), await t.run(() => ({ dark: matchMedia("(prefers-color-scheme: dark)").matches, calm: matchMedia("(prefers-reduced-motion: reduce)").matches }))); say("frames in a second:", await t.run(() => new Promise((ok) => { let n = 0; const end = performance.now() + 3000, f = () => { n++; performance.now() < end ? requestAnimationFrame(f) : ok(Math.round(n / 3)); }; requestAnimationFrame(f); }))); picture("saver"); shell("settings put global low_power 0; dumpsys battery reset");

title("Chrome's picture maker (the GPU process) is stopped, as Android does behind an app that's left"); 
{ const gpu = pids(/com\.android\.chrome/).filter((p) => /privileged/.test(p.name)); say(gpu); for (const g of gpu) shell(`kill -9 ${g.pid}`); await wait(4000); say(await where(t)); picture("gpu-gone"); await search(t, { most: 1 }); say("then", await where(t)); picture("gpu-gone-2"); }

title("To the end, then no internet in the middle of Saving");
if ((await where(t)).paused === "true") await t.tap("#play-resume"); await finish(t, "fine"); await t.tap("#save-open"); await wait(900); await t.tap("#save input:not([type=checkbox])"); await wait(1500); shell("input text Papa"); await wait(500); back(); await wait(700);
{ // the line goes dead the moment Save is pressed: what was asked never comes back
  shell("cmd connectivity airplane-mode enable"); await wait(200); await t.tap("#save button[type=submit]"); await wait(1500); await t.see("Save, with no internet"); picture("airplane"); await wait(6000); await t.see("a little later");
  say("online says", await t.run(() => navigator.onLine)); shell("cmd connectivity airplane-mode disable"); await wait(20000); await t.see("internet again"); say("waiting here:", await t.run(() => JSON.parse(localStorage.getItem("purna.unsent") ?? "[]").length)); picture("online-again"); }
process.exit(0);
