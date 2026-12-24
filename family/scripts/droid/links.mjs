// Buttons that are links: held for long they lead where they say, and no menu of the browser's comes up over them.
import { back, chrome, front, glass, link, nodes, picture, say, Tab, wait } from "./phone.mjs";
const menu = () => nodes().filter((n) => /new tab|incognito|Copy link|Preview/i.test(n.text)).map((n) => n.text);
const at = async (t, sel) => { const p = await t.run((s) => { const e = [...document.querySelectorAll(s)].find((e) => { const b = e.getBoundingClientRect(); return b.width && b.top > 0 && b.bottom < innerHeight && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }); const b = e?.getBoundingClientRect(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2, w: e.innerText || e.id } : null; }, sel); return p && { ...(await t.at(p.x, p.y)), w: p.w }; };
const go = async (path, sel, ms, how) => { link(path); await wait(6000); const t = await Tab.open(), a = await at(t, sel); if (!a) { say("not in view:", sel); t.close(); return; } if (how === "slide") await glass.slide(a.x, a.y, a.x + 40, a.y + 6, 200); else await glass.tap(a.x, a.y, ms); await wait(3500); const m = menu(); let u = ""; try { u = await t.run(() => location.pathname + location.hash); } catch { u = "(another page)"; } say(`${path} "${a.w}" ${how ?? `held ${ms} ms`}: now at ${u}, the browser's menu:`, m); picture(path.replace(/\W+/g, "-")); if (m.length) back(); t.close(); };
chrome("/", { fresh: true }); await wait(9000);
await go("/", "a[data-slot=button][href='/play']", 900); await go("/", "a[data-slot=button][href='/play']", 0, "slide");
await go("/family#example", "nav a[href^='#'][href*=rounds]", 900); await go("/play", "#play-care a", 900);
process.exit(0);
