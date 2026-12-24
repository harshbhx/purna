// A palm on the glass, and a finger beside it: Start, Fine, and what the palm does when it lifts.
import { chrome, glass, say, screen, Tab, wait } from "./phone.mjs";
import { begin, search, until, where } from "./player.mjs";
chrome("/play", { fresh: true }); await wait(9000); const t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(3000);
await t.run(() => { window.__clicks = []; addEventListener("click", (e) => window.__clicks.push(e.target.closest("button,label,a")?.id || e.target.tagName)); });
const s = screen(), palm = (p, y = 0.9) => glass.send([{ id: 1, x: s.w * 0.55, y: s.h * y, p, major: 340, minor: 260 }]), clicks = () => t.run(() => window.__clicks.splice(0));
const beside = async (sel, y) => { const at = await t.where(sel); await palm(95, y); await wait(900); await glass.tap(at.x, at.y, 110); await wait(700); const first = await clicks(); await palm(0, y); await wait(900); say(`${sel} beside a palm:`, first, "and when the palm lifts:", await clicks(), (await where(t)).stage); };
await beside("#play-start"); await wait(1500); if ((await where(t)).stage === "practice") await t.tap("#play-skip"); await wait(1500); await search(t, { most: 2 }); await clicks();
await beside("#play-pause"); await beside("#play-finish", 0.93); await until(t, (w) => w.stage === "feel"); await wait(900); await beside("#comfort-fine", 0.95);
process.exit(0);
