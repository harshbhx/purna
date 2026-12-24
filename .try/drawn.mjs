// The simple drawing: press what's seen of each one, by the browser's own idea of what's there. Which one does it come to?
import { launch, open, say } from "./lib.mjs";
const kinds = (process.env.WHICH ?? "chrome").split(",");
for (const kind of kinds) {
  const b = await launch(kind);
  for (const [w, h] of [[390, 844], [1280, 720], [844, 390]]) for (const theme of ["lamps", "flowers", "cups", "apples", "biscuits"]) for (const [level, large] of [["easy", false], ["dense", false], ["standard", true]]) {
    const sum = { n: 0, same: 0, nothing: 0, other: 0, brokenLights: 0, broken: 0, bare: 0, bareHit: 0 };
    for (const seed of [7, 23, 101]) {
      const { page, close } = await open(b, { w, h, calm: true, settings: { view: "drawing", level, large, theme, aloud: false }, path: `/play?seed=${seed}` });
      await page.locator("#play-start").click(); await page.waitForSelector("[data-stage=task]"); await page.waitForTimeout(700);
      const r = await page.evaluate(() => {
        const items = window.__engine.current.items("near"), g = [...document.querySelectorAll("#play-table [role=button]")], out = { n: 0, same: 0, nothing: 0, other: 0, brokenLights: 0, broken: 0, bare: 0, bareHit: 0 };
        const svg = document.querySelector("#play-table svg"), m = svg.getScreenCTM(), at = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(m); return document.elementFromPoint(p.x, p.y)?.closest("[role=button]"); };
        const cm = 18.5;
        items.forEach((it, i) => {
          const k = it.sizeCm / 6, body = g[i].querySelector(".nt-bowl, .nt-leaf");
          for (const [dx, dy] of [[0, 0.4], [1.8, 0.4], [-1.8, 0.4], [0, 1.8], [0, -0.7], [1.2, 1.2], [-1.2, 1.2], [2.6, 0.2], [-2.6, 0.2]]) {
            if (it.kind === "chipped" && Math.sign(dx) === (it.chip === "L" ? -1 : 1)) continue;       // there's nothing there
            const x = it.x + dx * k, y = it.u + dy * k;
            if (Math.abs(x) > cm - 0.5) continue;
            const e = at(x, y), j = g.indexOf(e); out.n++; if (it.kind === "chipped") out.broken++;
            if (j === i) out.same++; else if (j < 0) out.nothing++; else { out.other++; if (it.kind === "chipped" && items[j].kind === "whole") out.brokenLights++; }
          }
        });
        for (let x = -18; x < 18; x += 1.5) for (let y = -21; y < 21; y += 1.5) { const near = Math.min(...items.map((it) => Math.hypot(it.x - x, it.u + 0.4 - y) - it.sizeCm / 2)); if (near < 1.8) continue; out.bare++; if (at(x, y)) out.bareHit++; }
        return out;
      });
      for (const k in sum) sum[k] += r[k];
      await close();
    }
    const pc = (a, b) => `${(100 * a / Math.max(1, b)).toFixed(1)}%`;
    say(`${kind} ${w}x${h} ${theme} ${level}${large ? " large" : ""}: the same one ${pc(sum.same, sum.n)}, another ${pc(sum.other, sum.n)}, nothing ${pc(sum.nothing, sum.n)}; a broken one pressed lights a whole one: ${pc(sum.brokenLights, sum.broken)}; the bare table presses something: ${pc(sum.bareHit, sum.bare)}`);
  }
  await b.close();
}
