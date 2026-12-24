// The same people on a bad day: Back at every step, no internet when saving, an empty name, another round and another, the wrong button.
import { BASE, device, felt, folder, open, press, round, stage, tell, until, watch } from "./lib.mjs";
const b = await open(), ready = (p) => until(p, () => !!document.querySelector("canvas[data-drawn]"));
const where = async (p) => `${new URL(p.url()).pathname} ${await stage(p)} ${await p.evaluate(() => (document.querySelector("#paused-h, #feel-h, #result-h, h1")?.textContent ?? "").slice(0, 50))}`;
{ // Back, at every step
  const c = await device(b, { w: 360, h: 664 }), p = await c.newPage(), { shot } = folder("back"); watch(p, "back");
  await p.goto(`${BASE}/`); await p.waitForTimeout(900); await press(p, "#start"); await until(p, () => location.pathname === "/play"); await ready(p); await press(p, "#play-start"); await p.waitForTimeout(1200); console.log("in the lesson:", await where(p));
  await p.goBack(); await p.waitForTimeout(900); console.log("Back from the lesson:", await where(p)); await shot(p, "from-lesson");
  if ((await stage(p)) === "intro") { await round(p, { side: "R", on: async (m) => { if (m === "round") { await p.goBack(); await p.waitForTimeout(700); console.log("Back in a round:", await where(p)); await shot(p, "from-round"); await press(p, "#play-resume"); await p.waitForTimeout(400); } } }); }
  await p.goBack(); await p.waitForTimeout(900); console.log("Back at the question:", await where(p)); await shot(p, "from-feel");
  await press(p, "#save-open").catch(() => console.log("no save button")); await p.waitForTimeout(500); await p.goBack(); await p.waitForTimeout(900); console.log("Back with the save card open:", await where(p)); await shot(p, "from-save-card"); await tell(p, "after Back from the save card");
  await p.goBack(); await p.waitForTimeout(900); console.log("Back once more:", await where(p)); await shot(p, "from-first-screen"); await p.goForward().catch(() => {}); await p.waitForTimeout(1200); console.log("and forward again:", await where(p)); await shot(p, "forward");
  await c.close();
}
{ // no internet when saving, and an empty name
  const c = await device(b, { w: 360, h: 664, block: false }), p = await c.newPage(), { shot } = folder("offline"); watch(p, "offline");
  await p.goto(`${BASE}/play`); await ready(p); await p.waitForTimeout(2500); await round(p); await felt(p); await press(p, "#save-open"); await p.waitForTimeout(400); await press(p, "#save-go"); await p.waitForTimeout(700); await shot(p, "empty-name"); await tell(p, "saved with an empty name");
  if (await p.locator("#save-name").count()) await p.locator("#save-name").fill("Papa"); await c.setOffline(true); await press(p, "#save-go"); await p.waitForTimeout(4000); await shot(p, "saved-offline"); await tell(p, "saved without the internet");
  const open = p.locator("#play-result a[href^='/family']").first(); if (await open.count()) { await press(p, open); await p.waitForTimeout(2500); await shot(p, "page-offline"); await tell(p, "the page without the internet"); }
  await c.setOffline(false); await p.waitForTimeout(6000); await shot(p, "back-online"); await tell(p, "back online"); await c.close();
}
{ // another round, and another
  const c = await device(b, { w: 360, h: 664 }), p = await c.newPage(), { shot } = folder("sitting"); watch(p, "sitting");
  await p.goto(`${BASE}/play`); await round(p); await felt(p); await press(p, "#save-open"); await p.locator("#save-name").fill("Papa"); await press(p, "#save-go"); await until(p, () => !!document.getElementById("save-done")); await p.waitForTimeout(500);
  await press(p, "#play-again"); await p.waitForTimeout(600); await round(p, { start: "", side: "R" }); await shot(p, "between"); await tell(p, "between two rounds"); await press(p, "#comfort-fine"); await p.waitForTimeout(1500); await shot(p, "next-table"); await tell(p, "the next table");
  await round(p, { start: "" }); await shot(p, "between-2"); await press(p, "#feel-enough"); await p.waitForTimeout(1500); await shot(p, "enough"); await tell(p, "enough for today"); await shot(p, "enough-whole", true);
  await press(p, "#play-settings"); await p.waitForTimeout(700); await shot(p, "settings"); await tell(p, "settings"); await c.close();
}
await b.close();
