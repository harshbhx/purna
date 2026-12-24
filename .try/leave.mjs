// In the middle of a round: a swipe from the edge, another app, the phone locked, another page and back, sideways. Is the round still there?
import { Phone, play, say, wait, SITE, simctl } from "./phone.mjs";
import { heard, listen, wrong } from "./ears.mjs";
const p = await new Phone().join(), only = (process.env.ONLY ?? "edge app lock page sideways").split(" ");
const fresh = async (path = "/play") => { await p.go(path); await p.run(() => { localStorage.setItem("purna.settings", JSON.stringify({ practice: false })); }); await p.go(path); await wait(2000); await listen(p); await p.where(); };
const begin = async () => { await p.press(/^Start$/, { type: /Button/, quiet: true }); await wait(1800); say("begun", await p.state(), "found", await play(p, 2, { turns: false })); };
if (only.includes("edge")) {
  await fresh(); await begin();
  await p.drag(2, 420, 330, 425, 260, 0); await wait(1500); await p.shot("edge-swipe"); say("swiped from the edge:", await p.state().catch((e) => String(e).slice(0, 160)));
  await p.drag(14, 380, 250, 385, 300, 0); await wait(900); say("dragged from near the edge:", await p.state().catch((e) => String(e).slice(0, 160)));
  await p.press(/^Go on$/, { type: /Button/, tries: 2 }); await wait(600); say("on:", await p.state(), await heard(p));
  // From the top of the table down, as somebody pulls a page to load it again.
  await p.drag(200, 90, 200, 600, 400); await wait(1500); say("pulled down:", await p.state(), await p.run(() => performance.getEntriesByType("navigation")[0].type)); await p.shot("pulled");
  await p.drag(200, 640, 200, 150, 300); await wait(900); say("pushed up:", await p.state());
}
if (only.includes("app")) {
  await fresh(); await begin(); const b = await p.state();
  await p.native(); await p.mobile("pressButton", { name: "home" }); await wait(9000); await p.mobile("activateApp", { bundleId: "com.apple.mobilesafari" }); await wait(2500); await p.shot("back-from-app");
  say("another app for 9 s:", b.lit, "->", await p.state(), await heard(p)); await p.press(/^Go on$/, { type: /Button/, tries: 3 }); await wait(700); say("on:", await p.state(), await heard(p));
  say("found more:", await play(p, 1, { turns: false }), await heard(p)); await p.shot("on-again"); await wait(12000); say("a hint by now?", await heard(p), await p.state());
}
if (only.includes("lock")) {
  await p.native(); await p.s("POST", "/appium/device/lock", {}); await wait(4000); await p.s("POST", "/appium/device/unlock", {}); await wait(3000); await p.shot("unlocked"); say("locked for 4 s:", await p.state(), await heard(p));
}
if (only.includes("page")) {
  await fresh(); await begin(); const b = await p.state();
  p.open(`${SITE}/docs/safety`); await wait(5000); say("opened from another app, in the same Safari"); await p.shot("other-page"); for (const w of p.words(await p.tree(), 14)) say("  ", w);
  await p.press(/^Back$/, { type: /Button/ }); await wait(3500); p.last = null; await p.web(/\/play/, 4).catch((e) => say(String(e).slice(0, 200))); await p.shot("page-and-back"); say("before:", b.lit, "after:", await p.state().catch((e) => String(e).slice(0, 160)));
}
if (only.includes("sideways")) {
  await fresh(); await p.native(); await p.s("POST", "/orientation", { orientation: "LANDSCAPE" }); await wait(2500); p.off = null; await p.where(); await p.shot("sideways-first", 1200); say("wrong:", await wrong(p));
  await p.on("#play-start"); await wait(1800); await p.shot("sideways-round", 1200); await p.where(); say(await p.state(), "wrong:", await wrong(p), "found", await play(p, 2, { turns: false }));
  say("the phone's own edges:", await p.run(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"; document.body.append(d); const s = getComputedStyle(d), v = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]; d.remove(); return { v, pause: document.getElementById("play-pause")?.getBoundingClientRect().toJSON(), left: document.getElementById("look-left")?.getBoundingClientRect().toJSON() }; }));
  await p.on("#play-pause"); await wait(900); await p.shot("sideways-paused", 1200); say("wrong:", await wrong(p)); await p.on("#play-finish"); await wait(1500); await p.shot("sideways-feel", 1200); say("wrong:", await wrong(p)); await p.on("#comfort-fine"); await wait(2500); await p.shot("sideways-flower", 1200); say(await p.state(), "wrong:", await wrong(p));
  await p.native(); await p.s("POST", "/orientation", { orientation: "PORTRAIT" }); await wait(1500);
}
