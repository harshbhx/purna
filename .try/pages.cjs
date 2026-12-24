// Every public page in one engine: a picture, what it complains about, and a fingerprint of every element on it, so that an old
// browser's page can be laid over today's.
const { fs, path, SITE, sleep, start, open } = require("./lib.cjs"), zlib = require("zlib");
const PAGES = (process.env.PAGES || "/ /for-families /for-therapists /science /devices /about /updates /brand /results /pilot /trust /partners /paper /testers /guides /guides/eating-half-the-plate /docs /docs/safety /words /install /look /along /xr /join /offline /nowhere /play /family /family#demo /doctor /doctor#demo").split(" ");
const FULL = new Set((process.env.FULL || "/ /for-therapists /paper /doctor#demo /family#demo /guides/eating-half-the-plate").split(" "));
/** In the page: where every element is, and its colours as the eye gets them. */
function prints() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const g = cv.getContext("2d"), memo = {};
  const rgba = (s) => { if (memo[s]) return memo[s]; if (!s || s === "none") return (memo[s] = "-"); if (/^url/.test(s)) return (memo[s] = "url"); g.clearRect(0, 0, 1, 1); g.fillStyle = "#010203"; g.fillStyle = s; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return (memo[s] = d[0] + "," + d[1] + "," + d[2] + "," + d[3]); };
  const out = [], walk = (el, key, depth) => {
    if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|LINK|META)$/i.test(el.tagName)) return;
    const s = getComputedStyle(el), r = el.getBoundingClientRect(), svg = el instanceof SVGElement;
    let text = ""; for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) text += n.data;
    out.push([key, el.tagName.toLowerCase() + (el.id ? "#" + el.id : ""), String(svg ? el.className.baseVal : el.className).slice(0, 220), text.trim().slice(0, 30), Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height),
      rgba(s.backgroundColor), s.backgroundImage === "none" ? "" : s.backgroundImage.slice(0, 160), rgba(s.color), parseFloat(s.borderTopWidth) ? parseFloat(s.borderTopWidth) + " " + rgba(s.borderTopColor) : parseFloat(s.borderBottomWidth) ? parseFloat(s.borderBottomWidth) + " " + rgba(s.borderBottomColor) : "",
      svg ? rgba(s.fill) : "", svg ? rgba(s.stroke) : "", s.opacity, s.display, s.visibility, s.position]);
    if (depth > 60 || out.length > 9000) return;
    let i = 0; for (let c = el.firstElementChild; c; c = c.nextElementSibling) { if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|LINK|META)$/i.test(c.tagName)) continue; walk(c, key + "." + i++, depth + 1); }
  };
  walk(document.body, "b", 0);
  const root = document.getElementById("root");
  return { els: out, spill: document.documentElement.scrollWidth - innerWidth, alive: !!root && (Object.keys(root).some((k) => /^__react/.test(k)) || Object.keys(root.firstElementChild || {}).some((k) => /^__react/.test(k))), words: document.body.innerText.length, tall: document.documentElement.scrollHeight };
}
(async () => {
  const { b, v, name, dir } = await start(), sum = { name, v, pages: {} };
  console.log(name, v);
  for (const size of ["phone", "laptop"]) {
    const { c, p, said } = await open(b, size === "phone", !!process.env.DARK);
    for (const at of PAGES) {
      const file = (at === "/" ? "home" : at.slice(1).replace(/[/#?=]/g, "-")) + "." + size; said.length = 0;
      try {
        await p.goto("about:blank"); await p.goto(SITE + at, { waitUntil: "load", timeout: 25000 });
        await p.evaluate(() => (document.fonts ? Promise.race([document.fonts.ready.then(() => 1), new Promise((ok) => setTimeout(ok, 3000))]) : 1));
        await sleep(700);
        await p.evaluate(async () => { const all = document.documentElement.scrollHeight; for (let y = 0; y < Math.min(all, 16000); y += 700) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)); } scrollTo(0, 0); });
        await sleep(350);
        const f = await p.evaluate(prints);
        if (!process.env.NOPRINT) fs.writeFileSync(path.join(process.env.PRINTS || dir, file + ".json.gz"), zlib.gzipSync(JSON.stringify(f.els)));
        await p.screenshot({ path: path.join(dir, file + ".jpg"), type: "jpeg", quality: 55 });
        if (FULL.has(at)) await p.screenshot({ path: path.join(dir, file + ".full.jpg"), type: "jpeg", quality: 40, fullPage: true });
        sum.pages[file] = { n: f.els.length, spill: f.spill, alive: f.alive, words: f.words, tall: f.tall, said: Array.from(new Set(said)).slice(0, 6) };
      } catch (e) { sum.pages[file] = { broke: String(e.message).split("\n")[0].slice(0, 200), said: Array.from(new Set(said)).slice(0, 6) }; }
    }
    await c.close();
  }
  fs.writeFileSync(path.join(dir, "sum.json"), JSON.stringify(sum, null, 1));
  await b.close();
})().catch((e) => { console.log("STOPPED", String(e.stack).slice(0, 700)); process.exit(1); });
