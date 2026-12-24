// A family with a page in Safari puts Purna on the home screen, and opens it from there. Whose page is it?
import { Phone, say, wait, SITE, simctl } from "./phone.mjs";
import { seed } from "./seed.mjs";
const p = await new Phone().join(), tag = process.env.TAG ?? "";
const list = async (n = 60) => { const all = await p.tree(); for (const w of p.words(all, n)) say("  ", w); return all; };
const about = () => p.run(() => ({ at: location.pathname + location.hash.slice(0, 9), h: document.querySelector("#tab-h,h1")?.innerText, key: (localStorage.getItem("purna.familyKey") || "").length, alone: navigator.standalone, manifest: document.querySelector("link[rel=manifest]")?.href.slice(0, 60), empty: document.getElementById("app-empty")?.innerText, step: document.querySelector("[data-step=home]")?.innerText, cookies: document.cookie }));
const key = await seed(SITE, "Papa"); say("a page, its key has", key.length);
await p.go(`/join#k=${key}`, 3000).catch((e) => say(String(e).slice(0, 200))); await wait(3000); await p.web(/\/family/); await wait(2500);
say(await about()); await p.shot(`${tag}1-in-safari`);
await p.press(/^Page Menu$/, { type: /Button/ }); await wait(1500); await p.shot(`${tag}2-page-menu`); await list();
await p.press(/^Share/, { type: /Button|Cell/ }) || await p.press(/^Share/); await wait(3500); await p.shot(`${tag}3-share`);
let all = await list(90); const find = () => all.find((n) => /Add to Home Screen/i.test(n.label) && n.w > 0);
for (let i = 0; i < 5 && !(find() && find().y + 20 < p.glass[1] - 30); i++) { const more = all.find((n) => /^(View )?More$/i.test(n.label) && /Button|Cell/.test(n.type)); if (i === 1 && more) await p.tap(more.x + more.w / 2, more.y + more.h / 2); else await p.drag(200, 720, 200, 260, 350); await wait(1500); all = await p.tree(); }
const add = find(); say("add", add); await p.shot(`${tag}4-share-further`);
if (!add) { await list(120); process.exit(1); }
await p.tap(add.x + add.w / 2, add.y + add.h / 2); await wait(3000); await p.shot(`${tag}5-add`); await list();
await p.press(/^Add$/, { type: /Button/ }); await wait(4000); await p.shot(`${tag}6-added`);
await p.mobile("pressButton", { name: "home" }); await wait(1500); await p.shot(`${tag}7-home`); all = await list();
const icon = all.filter((n) => /^Purna/.test(n.label) && /Icon/.test(n.type)).pop(); say("icon", icon);
if (icon) { await p.tap(icon.x + icon.w / 2, icon.y + icon.h / 2); await wait(9000); await p.shot(`${tag}8-opened`); await list(40); p.last = null; say(await p.mobile("getContexts", { waitForWebviewMs: 5000 })); }
