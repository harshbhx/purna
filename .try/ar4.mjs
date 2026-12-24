import { readFileSync } from "node:fs";
import { finger, Hold, nodes, picture, press, say, Tab, wait, words } from "./phone.mjs";
const page = await Tab.open(/8799\/xr/);
await page.ask("Page.addScriptToEvaluateOnNewDocument", { source: readFileSync(new URL("./spy.js", import.meta.url), "utf8") });
await page.ask("Page.reload"); await wait(7000);
const state = () => page.run(() => ({ stage: document.querySelector("[data-stage]")?.getAttribute("data-stage"), start: document.querySelector("#xr-start")?.innerText, note: document.querySelector("#xr-note")?.innerText, caption: document.querySelector("#xr-caption")?.innerText, detail: document.querySelector("#xr-detail")?.innerText, pills: document.querySelector("#xr-pills")?.innerText, view: [innerWidth, innerHeight, devicePixelRatio], seen: { ...window.__seen, space: undefined, events: window.__seen?.events.slice(-6) } })).catch((e) => `(${e.message})`);
say("before", await state());
const hold = new Hold();
say("held", await hold.now().catch((e) => e.message));
await page.tap("#xr-start");
let there = false;
for (let i = 0; i < 14; i++) {
  await wait(1200);
  const all = nodes(), s = await state();
  say(`-- ${i}`, s); for (const w of words(all).slice(0, 16)) say("     ", w);
  picture(`open${i}`);
  if (s.stage === "running" && s.seen.poses > 0) { there = true; break; }
  if (s.note) break;
  press(/^(Allow|Allow this time|Allow while visiting the site|While using the app|Continue|Got it|OK|Accept.*|No thanks)$/i, all);
}
say(there ? "the camera is open" : "it didn't open");
if (there) for (const [x, y] of [[0, 0], [-25, 0], [-50, 0], [-25, 45], [-25, 90], [-25, 135], [-25, 180], [-25, -45], [-25, -90], [-25, -135]]) {
  await hold.turn(x, y, 0).catch((e) => say("hold:", e.message));
  await wait(2500);
  say("turned", [x, y], await hold.now().catch((e) => e.message), await state());
  picture(`turn${x}_${y}`);
}
say("at last", await page.run(() => ({ ...window.__seen, space: undefined })).catch((e) => e.message));
hold.close(); page.close(); process.exit(0);
