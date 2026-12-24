// The therapist's list a week later, with the line that puts the next look into their calendar.
import { BASE, device, felt, folder, open, press, round, until, watch } from "./lib.mjs";
const b = await open(), { shot } = folder("last");
for (const size of [{ w: 390, h: 720 }, { w: 1366, h: 650 }]) {
  const c = await device(b, size), p = await c.newPage(); watch(p, String(size.w)); await p.clock.install({ time: Date.now() - 7 * 86400e3 }); await p.clock.resume();
  await p.goto(`${BASE}/doctor`); await p.waitForTimeout(900); await press(p, p.getByRole("button", { name: "Start with someone new" }).first()); await p.locator("#new-name").fill("Ramesh"); await press(p, "#new-agreed"); await press(p, p.getByRole("button", { name: "Play the first round" }));
  await until(p, () => location.pathname === "/play" && !!document.querySelector("canvas[data-drawn]")); await round(p, { side: "R" }); await felt(p); await press(p, p.locator("#play-result a[href^='/doctor']").first()); await until(p, () => location.pathname === "/doctor"); await p.waitForTimeout(700); await press(p, "#keep-go"); await until(p, () => !!document.getElementById("hand-over-h")); await press(p, "#hand-over-done"); await p.waitForTimeout(500);
  const d = await device(b, { ...size, state: await c.storageState() }), q = await d.newPage(); watch(q, "later"); await q.goto(`${BASE}/doctor`); await q.waitForTimeout(1500); await q.locator("#every-week").scrollIntoViewIfNeeded(); await shot(q, `list-${size.w}`);
  const [file] = await Promise.all([q.waitForEvent("download"), press(q, q.locator("#every-week button"))]); console.log("file", file.suggestedFilename()); await q.waitForTimeout(400); await shot(q, `added-${size.w}`);
  await q.getByText("Ramesh").first().click(); await q.waitForTimeout(1200); await shot(q, `person-${size.w}`); await c.close(); await d.close();
}
await b.close();
