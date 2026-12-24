// A family with a page in Safari puts Purna on the home screen, and opens it from there. Whose page is it?
import { Phone, say, wait, SITE, simctl } from "./phone.mjs";
const p = await new Phone().join();
const list = async (n = 60) => { const all = await p.tree(); for (const w of p.words(all, n)) say("  ", w); return all; };
await p.go("/family"); await wait(2500);
say(await p.run(() => ({ h: document.querySelector("#tab-h,h1")?.innerText, key: (localStorage.getItem("purna.familyKey") || "").length, keys: Object.keys(localStorage), manifest: document.querySelector("link[rel=manifest]")?.href.slice(0, 120), steps: document.getElementById("steps")?.innerText })));
await p.shot("safari-family");
await p.press(/^Page Menu$/, { type: /Button/ }); await wait(1800); await p.shot("page-menu"); await list();
await p.press(/^Share/, { type: /Button|Cell|StaticText/ }); await wait(3500); await p.shot("share-sheet");
let all = await list(90), add = all.find((n) => /Add to Home Screen/i.test(n.label));
for (let i = 0; i < 4 && !(add && add.vis && add.y < 820); i++) { await p.drag(200, 700, 200, 250, 400); await wait(1200); all = await p.tree(); add = all.find((n) => /Add to Home Screen/i.test(n.label)); }
say("add", add); await p.shot("share-sheet-more");
if (add) { await p.tap(add.x + add.w / 2, add.y + add.h / 2); await wait(3000); await p.shot("add-sheet"); await list(); await p.press(/^Add$/, { type: /Button/ }); await wait(3500); await p.shot("after-add"); }
