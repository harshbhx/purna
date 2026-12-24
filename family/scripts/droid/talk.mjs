// TalkBack: Start is found and pressed by it, once, and what it reads isn't pressed on the way.
import { back, chrome, front, glass, picture, say, screen, shell, Tab, wait } from "./phone.mjs";
import { until, where } from "./player.mjs";
const P = "com.google.android.marvin.talkback";
chrome("/play", { fresh: true }); await wait(9000);
let t = await Tab.open(); await until(t, (w) => w.stage === "intro"); const at = await t.where("#play-start");
await t.run(() => { window.__clicks = []; window.__touch = 0; addEventListener("click", (e) => window.__clicks.push([e.target.closest("button")?.id || e.target.tagName, e.isTrusted, e.detail])); addEventListener("touchstart", () => window.__touch++, true); });
shell(`settings put secure enabled_accessibility_services ${P}/${P}.TalkBackService; settings put secure accessibility_enabled 1`); await wait(12000); say("in front", front()); picture("talkback");
for (let i = 0; i < 4 && !/chrome/.test(front()); i++) { back(); await wait(2500); say("in front", front()); }
await glass.tap(at.x, at.y, 120); await wait(2500); picture("touched-once"); say("one touch:", await where(t), await t.run(() => ({ c: window.__clicks, t: window.__touch })));
await glass.tap(at.x, at.y, 60); await wait(90); await glass.tap(at.x, at.y, 60); await wait(3000); picture("touched-twice"); say("two quick ones:", await where(t), await t.run(() => ({ c: window.__clicks, t: window.__touch })));
shell("settings put secure enabled_accessibility_services null; settings put secure accessibility_enabled 0"); process.exit(0);
