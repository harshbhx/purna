// A family with a page in Safari puts Purna on the home screen, and opens it from there. Whose page is it?
import { Phone, say, wait, SITE } from "./phone.mjs";
import { seed } from "./seed.mjs";
const p = await new Phone().join(), tag = process.env.TAG ?? "";
const list = async (n = 60) => { const all = await p.tree(); for (const w of p.words(all, n)) say("  ", w); return all; };
const about = () => p.run(() => ({ at: location.pathname + location.hash.slice(0, 9), h: document.querySelector("#tab-h,h1")?.innerText, key: (localStorage.getItem("purna.familyKey") || "").length, alone: navigator.standalone, manifest: document.querySelector("link[rel=manifest]")?.href.slice(0, 44), empty: document.getElementById("app-empty")?.innerText, step: document.querySelector("[data-step=home]")?.innerText, ua: navigator.userAgent.replace(/.*(Version\/\S+).*/, "$1"), top: getComputedStyle(document.body).backgroundColor, keys: Object.keys(localStorage) }));
const key = await seed(SITE, "Papa"); say("a page, its key has", key.length);
await p.go("/offline"); await p.run((k) => { localStorage.clear(); localStorage.setItem("purna.familyKey", k); }, key); await p.go("/family"); await wait(4000);
say(await about()); await p.shot(`${tag}1-in-safari`);
let all = await p.tree(); const tried = new Set(), on = (n) => p.tap(n.x + n.w / 2, n.y + n.h / 2), add = () => all.find((n) => /Add to Home Screen/i.test(n.label) && n.w > 0 && n.y + n.h < p.glass[1] - 8);
for (let i = 0; i < 9 && !add(); i++) {
  const b = (re) => all.find((n) => /Button|Cell|MenuItem/.test(n.type) && re.test(n.label || n.name) && n.vis && !tried.has(n.label || n.name)), it = b(/^Share(…|\.\.\.)?$/) ?? b(/^(View )?More$/) ?? b(/^Page Menu$/) ?? b(/^Edit Actions/);
  if (it && !(all.some((n) => /^(Copy|Add to Favorites|Add Bookmark)/i.test(n.label)) && /Edit/.test(it.label))) { tried.add(it.label || it.name); say(`press "${it.label || it.name}"`); await on(it); await wait(2800); } else { say("further down"); await p.drag(200, p.glass[1] * 0.8, 200, p.glass[1] * 0.3, 350); await wait(1300); }
  await p.shot(`${tag}2-way-${i}`); all = await list(46);
}
if (!add()) { say("no way to the home screen found"); process.exit(1); }
await on(add()); await wait(3500); await p.shot(`${tag}3-add`); await list();
await p.press(/^Add$/, { type: /Button/ }); await wait(4000);
await p.mobile("pressButton", { name: "home" }); await wait(2000); await p.shot(`${tag}4-home`); all = await p.tree();
const icon = all.filter((n) => /^Purna/.test(n.label) && /Icon|Button/.test(n.type) && n.vis).pop(); say("icon", icon);
if (!icon) { await list(); process.exit(1); }
await on(icon); await wait(9000); await p.shot(`${tag}5-opened`); await list(24);
p.last = null; await p.web(/localhost/, 6, /webapp/).then(async () => say("THE APP:", await about()), async (e) => { say(String(e).slice(0, 400)); say(await p.mobile("getContexts", { waitForWebviewMs: 4000 })); });
// Closed and opened again, as on the next day.
await p.native(); await p.mobile("terminateApp", { bundleId: "com.apple.webapp" }).catch((e) => say(String(e).slice(0, 160))); await p.mobile("pressButton", { name: "home" }); await wait(1500); all = await p.tree(); const again = all.filter((n) => /^Purna/.test(n.label) && /Icon|Button/.test(n.type) && n.vis).pop(); if (again) { await on(again); await wait(7000); await p.shot(`${tag}6-next-day`); p.last = null; await p.web(/localhost/, 5, /webapp/).then(async () => say("THE NEXT DAY:", await about()), (e) => say(String(e).slice(0, 300))); }
