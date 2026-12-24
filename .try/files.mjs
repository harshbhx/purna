// Files and sending, as somebody slow does it: the question "Do you want to download?" stands for eight seconds before they press.
import { Phone, say, wait, SITE, simctl } from "./phone.mjs";
import { seed } from "./seed.mjs";
import { heard, listen, wrong } from "./ears.mjs";
import { execSync } from "node:child_process";
const p = await new Phone().join(), list = async (n = 40, re) => { const all = await p.tree(); for (const w of p.words(all, 200).filter((x) => !re || re.test(x)).slice(0, n)) say("  ", w); return all; };
const saved = () => { try { return execSync(`find "$HOME/Library/Developer/CoreSimulator/Devices/${p.udid}/data" -newer /tmp/mark \\( -name "purna*" -o -name "*.ics" -o -name "*.csv" \\) 2>/dev/null | head`, { encoding: "utf8" }).trim(); } catch { return "?"; } };
execSync("touch /tmp/mark");
const key = await seed(SITE, "Papa"); await p.go("/play"); await p.run((k) => { localStorage.setItem("purna.familyKey", k); }, key); await p.go("/family#family"); await wait(3000); await listen(p); await p.where(); await p.shot("family-tab"); say(await p.run(() => document.getElementById("home-screen")?.innerText), "wrong:", await wrong(p));
for (const [name, sel, slow] of [["csv", "#data button", 8000], ["reminder", "#remind button[type=submit]", 1500]]) {
  await p.run((s) => { document.querySelector(s).scrollIntoView({ block: "center" }); }, sel); await wait(600); await p.on(sel); await wait(2500); await p.shot(`${name}-asked`); await list(16, /ownload|View|Cancel|Add|Calendar|Papa|purna/i);
  await wait(slow); const did = await p.press(/^Download$/, { type: /Button/, tries: 2 }); await wait(3500); await p.shot(`${name}-after`); say(name, did ? "pressed Download" : "no question", "files:", saved(), "page says:", await p.run(() => [document.getElementById("data-said")?.innerText, document.getElementById("remind-said")?.innerText]));
}
await p.run(() => scrollTo(0, 0)); await wait(500); await p.press(/^Show the invite$/, { type: /Button/ }); await wait(1500); await p.shot("invite"); say("wrong:", await wrong(p)); await p.press(/^WhatsApp and more$/, { type: /Button/ }); await wait(3500); await p.shot("share-invite"); await list(14);
say(await heard(p).catch((e) => String(e).slice(0, 100)));
