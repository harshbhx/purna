// Dr Shah, neurologist, a clinic computer (1366 x 768, so 1366 x 650 of page), between two patients.
import { BASE, device, folder, open, press, tell, until, watch } from "./lib.mjs";
const b = await open(), c = await device(b, { w: 1366, h: 650, motion: true }), p = await c.newPage(), { shot } = folder("shah"); watch(p, "shah");
const scroll = async (n, name) => { for (let i = 1; i <= n; i++) { await p.evaluate(() => scrollBy({ top: innerHeight - 90, behavior: "instant" })); await p.waitForTimeout(800); await shot(p, `${name}-${i}`); } };
await p.goto(`${BASE}/`); await p.waitForTimeout(2500); await shot(p, "home"); await tell(p, "home"); await scroll(9, "home");
for (const [path, n] of [["/for-therapists", 7], ["/science", 4], ["/trust", 5], ["/about", 4], ["/partners", 3], ["/pilot", 3]]) {
  await p.goto(`${BASE}${path}`); await p.waitForTimeout(1500); await shot(p, path.slice(1)); await tell(p, path); await scroll(n, path.slice(1));
}
await b.close();
