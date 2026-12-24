// Back, at every step, by button and by a swipe from the edge: where does it lead, and is anything lost?
import { back, backSwipe, chrome, front, link, nodes, picture, press, say, shell, Tab, title, wait, words } from "./phone.mjs";
import { begin, finish, search, until, where } from "./player.mjs";
const HOW = process.env.HOW === "swipe" ? backSwipe : back;
if (process.env.HOW === "swipe") { shell("cmd overlay enable com.android.internal.systemui.navbar.gestural"); await wait(3000); }
const step = async (t, what) => { HOW(); await wait(1500); const f = front(); let w = null; try { w = await where(t); } catch { /* gone */ } say(`${what}: ->`, f.split("/")[1] ?? f, w ?? "the page has gone"); return w; };
// The link comes from another app: Settings stands for the app with the message.
const come = async (path) => { shell("am start -W -a android.settings.SETTINGS"); await wait(1500); link(path); await wait(6000); return Tab.open(/localhost:8799/); };
chrome("/play", { fresh: true }); await wait(8000);

title("From the first screen, reached by a link");
let t = await come("/play"); await until(t, (w) => w.stage === "intro"); await step(t, "first screen"); picture("left"); t.close();

title("Each step of a round");
t = await come("/play"); await until(t, (w) => w.stage === "intro"); await wait(1200);
await t.tap("#play-settings"); await wait(900); await step(t, "Settings open"); say("sheet still there:", await t.run(() => !!document.querySelector("[role=dialog]")));
await t.tap("#play-start"); await until(t, (w) => w.stage === "practice"); await wait(700); await step(t, "in the lesson");
await begin(t); await search(t, { most: 3 }); await step(t, "in the round"); picture("paused"); await step(t, "paused"); await wait(500); await t.see("then"); picture("after-pause-back");
await begin(t, { lesson: "skip" }); await search(t, { most: 3 }); await finish(t, null); await step(t, "at the question"); await t.see("then"); await step(t, "at the flower"); await t.see("then"); picture("first-again");
await t.tap("#play-last"); await wait(1500); await t.see("See it"); await step(t, "at the older flower");
await begin(t, { lesson: "skip" }); await search(t, { most: 3 }); await finish(t, "dizzy"); await t.see("dizzy"); await step(t, "at the advice"); await t.see("then");
await step(t, "again"); if ((await where(t).catch(() => ({}))).stage) await step(t, "and again"); picture("end"); t.close();

title("In a sitting, with the page's own Save, and the privacy page beside it");
t = await come("/play"); await until(t, (w) => w.stage === "intro"); await wait(1200);
await begin(t, { lesson: "skip" }); await search(t, { most: 4 }); await finish(t, "fine"); await t.tap("#save-open"); await wait(900);
await t.run(() => document.querySelector("#save a[target=_blank]").scrollIntoView({ block: "center" })); await t.tap("#save a[target=_blank]"); await wait(4000); picture("privacy"); say("beside it:", (await Tab.all()).map((x) => x.url)); await step(t, "Back from the privacy page"); await t.see("then"); picture("back-from-privacy");
await t.tap("#save input:not([type=checkbox])"); await wait(1800); shell("input text Papa"); await wait(900); picture("typing"); HOW(); await wait(1200); say("Back with the keyboard up:", await where(t), "typed", await t.run(() => document.querySelector("#save input:not([type=checkbox])")?.value)); picture("keyboard-down");
await step(t, "once more, with a name typed"); await t.see("then"); picture("after-typed-back"); t.close();
if (process.env.HOW === "swipe") shell("cmd overlay enable com.android.internal.systemui.navbar.threebutton");
process.exit(0);
