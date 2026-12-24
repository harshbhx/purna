// TalkBack: a finger that explores finds Start and presses nothing; two quick ones press it, once.
import { back, chrome, front, glass, picture, say, shell, Tab, wait } from "./phone.mjs";
import { until, where } from "./player.mjs";
const P = "com.google.android.marvin.talkback";
chrome("/play", { fresh: true }); await wait(9000);
const t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(2500); const at = await t.where("#play-start"), hear = await t.where("#play-hear, #play-listen, main button:nth-of-type(2)");
await t.run(() => { window.__clicks = []; window.__touch = 0; addEventListener("click", (e) => window.__clicks.push([e.target.closest("button")?.id || e.target.tagName, e.isTrusted, e.detail])); addEventListener("touchstart", () => window.__touch++, true); });
const now = async (what) => say(what, (await where(t)).stage, await t.run(() => ({ clicks: window.__clicks, touches: window.__touch })));
for (const k of ["POST_NOTIFICATIONS", "READ_PHONE_STATE", "BLUETOOTH_CONNECT", "RECORD_AUDIO"]) shell(`pm grant ${P} android.permission.${k}`);
shell(`settings put secure enabled_accessibility_services ${P}/${P}.TalkBackService; settings put secure accessibility_enabled 1`); await wait(12000); say("in front", front());
for (let i = 0; i < 3 && !/chrome/.test(front()); i++) { back(); await wait(2500); say("in front", front()); }
await glass.slide(at.x - 200, at.y + 260, at.x, at.y, 1200, 0, 900); await wait(2500); picture("explored"); await now("a finger that explored as far as Start:");
await glass.tap(at.x, at.y, 60); await wait(110); await glass.tap(at.x, at.y, 60); await wait(3500); picture("pressed"); await now("two quick ones:");
shell("settings put secure accessibility_enabled 0"); process.exit(0);
