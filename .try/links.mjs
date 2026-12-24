// Every link, picture and file of every public page: does it open, does every #place exist, and what does each page say (for comparing).
import { mkdirSync, writeFileSync } from "node:fs";
import { BASE, OUT, device, open } from "./lib.mjs";
mkdirSync(OUT, { recursive: true });
const b = await open(), map = await (await fetch(`${BASE}/sitemap.xml`)).text(), first = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const todo = [...new Set([...first, "/doctor", "/join", "/404", "/offline", "/family", "/play", "/play?check", "/doctor#demo", "/family#example"])], done = new Map(), places = [], files = new Map(), outside = new Map(), texts = {}, bad = [];
console.log("in the sitemap:", first.length);
const clean = (u) => u.pathname + u.search;
async function one(c, path) {
  const p = await c.newPage(); const wrong = [];
  p.on("pageerror", (e) => wrong.push("PAGE ERROR " + e.message.slice(0, 200))); p.on("console", (m) => { if (m.type() === "error") wrong.push("CONSOLE " + m.text().slice(0, 200)); });
  p.on("response", (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
  try {
    const r = await p.goto(BASE + path, { waitUntil: "load" }); await p.waitForTimeout(900);
    const tall = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < tall; y += 900) { await p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await p.waitForTimeout(40); }
    // Whatever folds, opened, so that what's inside it counts too.
    await p.evaluate(() => { for (const d of document.querySelectorAll("details")) d.open = true; }); for (const x of await p.locator("main button[aria-expanded=false]").all()) { await x.click({ timeout: 800 }).catch(() => {}); }
    await p.waitForTimeout(300);
    const got = await p.evaluate(() => ({
      title: document.title, ids: [...document.querySelectorAll("[id],a[name]")].map((e) => e.id || e.getAttribute("name")),
      links: [...document.querySelectorAll("a[href]")].map((a) => ({ to: a.href, raw: a.getAttribute("href"), said: (a.textContent.trim() || a.getAttribute("aria-label") || a.querySelector("img")?.alt || "").replace(/\s+/g, " ").slice(0, 70), seen: a.checkVisibility(), blank: a.target, dl: a.hasAttribute("download") })),
      media: [...document.querySelectorAll("img,source,video,audio,link[rel*=icon],link[rel=preload],link[rel=alternate],link[rel=canonical],meta[property='og:image']")].flatMap((e) => [e.currentSrc, e.getAttribute("src"), e.getAttribute("href"), e.getAttribute("content"), ...(e.getAttribute("srcset") ?? "").split(/,\s+/).map((s) => s.trim().split(" ")[0])]).filter(Boolean),
      broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.checkVisibility()).map((i) => i.src),
      words: document.body.innerText, h1: [...document.querySelectorAll("h1")].map((h) => h.textContent),
    }));
    done.set(path, { status: r?.status(), ids: new Set(got.ids), title: got.title, h1: got.h1 }); texts[path] = got.words;
    for (const x of got.broken) wrong.push("broken picture " + x);
    for (const l of got.links) {
      const u = new URL(l.to);
      if (!/^https?:$/.test(u.protocol)) { outside.set(l.to.slice(0, 160), [...(outside.get(l.to.slice(0, 160)) ?? []), path]); continue; }
      if (u.origin === new URL(BASE).origin || /^purna\.byharsh\.cv$/.test(u.host)) {
        const at = clean(u); if (u.hash && !/^#(k|t|c)=/.test(u.hash)) places.push({ from: path, to: at, hash: decodeURIComponent(u.hash.slice(1)), said: l.said });
        if (/\.[a-z0-9]{2,5}$/i.test(u.pathname) || l.dl) files.set(at, [...(files.get(at) ?? []), path]); else if (!done.has(at) && !todo.includes(at) && !u.pathname.startsWith("/api/") && !u.pathname.startsWith("/hackathon")) todo.push(at);
        if (l.said === "") wrong.push("a link without words: " + l.raw);
      } else outside.set(u.href, [...(outside.get(u.href) ?? []), path]);
    }
    for (const m of got.media) { try { const u = new URL(m, BASE + path); if (u.origin === new URL(BASE).origin || u.host === "purna.byharsh.cv") files.set(clean(u), [...(files.get(clean(u)) ?? []), path]); } catch { /* data: */ } }
  } catch (e) { wrong.push("did not open: " + e.message.slice(0, 200)); done.set(path, { status: 0, ids: new Set() }); }
  if (wrong.length) bad.push({ path, wrong: [...new Set(wrong)] });
  await p.close();
}
const lanes = await Promise.all([0, 1, 2, 3].map(() => device(b, { w: 1280, h: 900 }))); let at = 0, busy = 0;
await Promise.all(lanes.map(async (c) => { for (;;) { if (at < todo.length) { busy++; await one(c, todo[at++]); busy--; } else if (busy) await new Promise((r) => setTimeout(r, 100)); else break; } }));
await b.close();
console.log("pages opened:", done.size);
for (const [p, d] of done) if (d.status !== 200) console.log("STATUS", d.status, p);
for (const x of bad) console.log("WRONG", x.path, "\n   ", x.wrong.join("\n    "));
let n = 0; const missing = new Map(); for (const x of places) { const d = done.get(x.to); n++; if (!d || !d.ids.has(x.hash)) missing.set(`${x.to}#${x.hash}`, [...(missing.get(`${x.to}#${x.hash}`) ?? []), `${x.from} "${x.said}"`]); }
console.log("places linked to:", n); for (const [k, v] of missing) console.log("NO SUCH PLACE", k, "from", [...new Set(v)].slice(0, 5).join(" ; "));
let f = 0; for (const [k, from] of files) { const r = await fetch(BASE + k).catch(() => null); f++; const kind = r?.headers.get("content-type") ?? "", size = r ? (await r.arrayBuffer()).byteLength : 0; if (!r || r.status !== 200 || size < 60 || (/text\/html/.test(kind) && !/\.html?$/.test(k))) console.log("FILE", r?.status, kind, size, k, "from", [...new Set(from)].slice(0, 3).join(" ")); }
console.log("files:", f);
const titles = new Map(); for (const [p, d] of done) if (d.title) titles.set(d.title, [...(titles.get(d.title) ?? []), p]); for (const [t, ps] of titles) if (ps.length > 1) console.log("SAME TITLE", t, ps.join(" "));
for (const [p, d] of done) if ((d.h1 ?? []).length !== 1) console.log("H1", (d.h1 ?? []).length, p, (d.h1 ?? []).join(" / ").slice(0, 100));
// What's outside: asked once each, kindly.
const out = [...outside].filter(([u]) => /^https?:/.test(u)), odd = [...outside].filter(([u]) => !/^https?:/.test(u)); console.log("other addresses:", out.length, "; mail and so on:", odd.map(([u, f]) => `${u.slice(0, 90)} (${new Set(f).size})`).join(" | "));
const ask = async ([u, from]) => { try { const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36", accept: "text/html,*/*" } }); const t = (await r.text().catch(() => "")).slice(0, 4000); const name = /<title[^>]*>([^<]*)/i.exec(t)?.[1]?.trim().slice(0, 90) ?? ""; return `${r.status} ${u} ${r.url !== u ? `-> ${r.url.slice(0, 120)}` : ""} "${name}" from ${[...new Set(from)].slice(0, 3).join(" ")}`; } catch (e) { return `ERR ${e.name} ${e.cause?.code ?? ""} ${u} from ${[...new Set(from)].slice(0, 3).join(" ")}`; } };
const answers = []; for (let i = 0; i < out.length; i += 8) answers.push(...await Promise.all(out.slice(i, i + 8).map(ask)));
writeFileSync(`${OUT}/outside.txt`, answers.sort().join("\n")); console.log("outside, not 200:\n" + answers.filter((a) => !a.startsWith("200")).join("\n"));
writeFileSync(`${OUT}/texts.json`, JSON.stringify(texts)); writeFileSync(`${OUT}/pages.txt`, [...done].map(([p, d]) => `${d.status} ${p}  ${d.title ?? ""}`).join("\n"));
