// A family with a page in Safari puts Purna on the home screen, and opens it from there. Whose page is it?
import { Phone, say, wait, SITE, simctl } from "./phone.mjs";
const p = await new Phone().join();
const list = async (n = 80) => { for (const w of p.words(await p.tree(), n)) say("  ", w); };
p.open(`${SITE}/family`); await wait(5000); await p.web(/\/family/); say(await p.run(() => ({ h: document.querySelector("h1,#tab-h")?.innerText, key: (localStorage.getItem("purna.familyKey") || "").length, home: document.getElementById("home-screen")?.innerText, manifest: document.querySelector("link[rel=manifest]")?.href })));
p.shot("safari-page"); await list();
await p.press(/^More$|MoreMenuButton|ShareButton|^Share$/, { type: /Button/ }); await wait(1500); p.shot("more"); await list();
