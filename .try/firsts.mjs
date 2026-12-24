// The first screen of every public page on the commonest clinic computer (1366 x 768, 650 of it page), and which buttons the lower edge cuts.
import { BASE, device, folder, open } from "./lib.mjs";
const b = await open(), map = await (await fetch(`${BASE}/sitemap.xml`)).text(), pages = [...new Set([...[...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((x) => !/^\/(guides|docs|hi|gu)\/./.test(x)), "/guides/what-is-spatial-neglect", "/docs/safety", "/doctor", "/join"])];
const w = Number(process.argv[2] ?? 1366), h = Number(process.argv[3] ?? 650), c = await device(b, { w, h }), p = await c.newPage(), { shot } = folder(`firsts-${w}`);
for (const path of pages) {
  await p.goto(BASE + path); await p.waitForTimeout(700); await shot(p, path.slice(1).replace(/\//g, "_") || "home");
  const cut = await p.evaluate(() => [...document.querySelectorAll("main a, main button")].filter((e) => e.checkVisibility()).map((e) => ({ r: e.getBoundingClientRect(), said: (e.textContent.trim() || e.getAttribute("aria-label") || "").slice(0, 40), big: e.getBoundingClientRect().height >= 44 })).filter((x) => x.big && x.r.width > 40));
  const seen = cut.filter((x) => x.r.bottom <= h), half = cut.filter((x) => x.r.top < h && x.r.bottom > h + 2); console.log(`${path}: whole ${seen.length ? seen.map((x) => x.said).join(" / ") : "NO BUTTON IN VIEW"}; cut: ${half.map((x) => `${x.said} (${Math.round(x.r.top)}-${Math.round(x.r.bottom)})`).join(" / ")}; first below: ${cut.find((x) => x.r.top >= h)?.said ?? "-"} at ${Math.round(cut.find((x) => x.r.top >= h)?.r.top ?? 0)}`);
}
await b.close();
