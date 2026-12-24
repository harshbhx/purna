// The side, by its word, held for long: when does it change?
import { chrome, glass, say, Tab, wait } from "./phone.mjs";
import { until } from "./player.mjs";
chrome("/play", { fresh: true }); await wait(9000); const t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(3000);
const p = await t.run(() => { const b = [...document.querySelectorAll("#play-side label")].pop().getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }), a = await t.at(p.x, p.y), read = () => t.run(() => document.querySelector("#play-side input:checked").value);
await glass.tap(a.x, a.y, 800); for (let i = 0; i < 8; i++) { await wait(250); say(`${(i + 1) * 250} ms after it lifted:`, await read()); }
process.exit(0);
