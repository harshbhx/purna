// Every button of every public page, pressed once on a fresh page: does anything happen? What didn't is listed.
import { BASE, OUT, device, open } from "./lib.mjs";
const b = await open(), map = await (await fetch(`${BASE}/sitemap.xml`)).text(), pages = [...new Set([...[...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname), "/doctor", "/join", "/doctor#demo", "/family#example", "/play?check"])];
let pressed = 0; const w = Number(process.argv[2] ?? 1280), h = w < 700 ? 700 : 850;
const state = (p) => p.evaluate(() => { const s = [...document.querySelectorAll("input,textarea,select")].map((e) => (e.type === "checkbox" || e.type === "radio" ? e.checked : e.value)).join("|"); let k = 0; const all = document.documentElement.outerHTML + s + location.href; for (let i = 0; i < all.length; i++) k = (k * 31 + all.charCodeAt(i)) | 0; return `${k}:${Math.round(scrollY)}:${[...document.querySelectorAll("audio,video")].map((a) => a.paused).join()}:${document.activeElement?.id || document.activeElement?.tagName}`; });
async function one(path) {
  const c = await device(b, { w, h, perms: ["clipboard-read", "clipboard-write"] }); c.setDefaultTimeout(5000);
  const p = await c.newPage(); let news = []; const errs = [];
  p.on("pageerror", (e) => errs.push("PAGE ERROR " + e.message.slice(0, 200))); p.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE " + m.text().slice(0, 200)); });
  p.on("download", (d) => news.push("download " + d.suggestedFilename())); c.on("page", (q) => news.push("new page " + q.url())); p.on("dialog", (d) => { news.push("dialog"); void d.dismiss(); });
  await p.addInitScript(() => { window.__said = []; const o = window.print; window.print = () => { window.__said.push("print"); }; void o; for (const k of ["speak"]) if (window.speechSynthesis) { const f = speechSynthesis[k].bind(speechSynthesis); speechSynthesis[k] = (u) => { window.__said.push("speak"); f(u); }; } const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__said.push("play"); return pl.call(this); }; const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__said.push("sound"); return st.apply(this, a); }; if (navigator.clipboard) { const wt = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (x) => { window.__said.push("copied"); return wt(x); }; } navigator.share = undefined; });
  const fresh = async () => { await p.goto("about:blank"); await p.goto(BASE + path, { waitUntil: "load" }); await p.waitForTimeout(1200); };
  try {
    await fresh(); const count = await p.locator("button:visible, summary:visible, [role=button]:visible, [role=tab]:visible, label:visible:has(input)").count();
    for (let i = 0; i < Math.min(count, 60); i++) {
      if (i) await fresh();
      const e = p.locator("button:visible, summary:visible, [role=button]:visible, [role=tab]:visible, label:visible:has(input)").nth(i); if (!(await e.count())) break;
      const info = await e.evaluate((x) => ({ said: (x.textContent.trim() || x.getAttribute("aria-label") || x.id || x.outerHTML.slice(0, 80)).replace(/\s+/g, " ").slice(0, 60), off: x.disabled || x.getAttribute("aria-disabled") === "true", on: x.querySelector?.("input")?.checked || x.getAttribute("aria-pressed") === "true" || x.getAttribute("aria-selected") === "true", box: (() => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })() }));
      await e.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(150); const was = await state(p); news = []; await p.evaluate(() => { window.__said = []; });
      let how = ""; try { await (w < 700 ? e.tap({ timeout: 3000 }) : e.click({ timeout: 3000 })); } catch (x) { how = "CANT PRESS " + x.message.split("\n").slice(0, 1).join(" ").slice(0, 120) + (/intercepts/.exec(x.message) ? " covered by " + /<[^>]{0,120}/.exec(x.message.slice(x.message.indexOf("intercepts") - 200))?.[0] : ""); }
      await p.waitForTimeout(700); pressed++; let now = ""; let said = []; try { now = await state(p); said = await p.evaluate(() => window.__said ?? []); } catch { now = "left"; }
      if (how) console.log(`${path}  "${info.said}"  ${how}`); else if (now === was && !news.length && !said.length && !info.off && !info.on) console.log(`NOTHING HAPPENS ${path}  "${info.said}"`);
      if (info.box[1] < 44 && !info.off) console.log(`SMALL ${path} "${info.said}" ${info.box.join("x")}`);
      if (errs.length) { console.log(`ERR ${path} after "${info.said}": ${errs.splice(0).slice(0, 3).join(" || ")}`); }
    }
    if (count > 60) console.log("only 60 of", count, path);
  } catch (e) { console.log("STOPPED", path, e.message.slice(0, 200)); }
  await c.close();
}
let at = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (at < pages.length) await one(pages[at++]); }));
console.log("pages", pages.length, "buttons pressed", pressed); await b.close();
