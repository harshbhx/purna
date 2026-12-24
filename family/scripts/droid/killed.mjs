// Android closes Chrome behind somebody's back, as it does on a phone with little memory: what's left of a round when they come back?
import { back, chrome, front, home, picture, say, shell, Tab, title, wait } from "./phone.mjs";
import { begin, finish, pids, search, until, where } from "./player.mjs";
const again = async (how) => { shell("am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.MAIN -c android.intent.category.LAUNCHER"); await wait(7000); say(`${how}: in front`, front()); const t = await Tab.open(/localhost:8799/, 40); await wait(2500); await t.see(how); picture(how.replace(/\W+/g, "-")); return t; };
const kill = async () => { home(); await wait(2500); say("Chrome's own", pids().length, "processes"); shell("am kill com.android.chrome"); await wait(1500); const left = pids(); say("after am kill", left.length); if (left.length) { shell("kill -9 $(pidof com.android.chrome)"); await wait(1500); say("after kill -9", pids().length); } };
const keeps = (t) => t.run(() => ({ session: Object.fromEntries(Object.entries(sessionStorage).map(([k, v]) => [k, v.length])), local: Object.fromEntries(Object.entries(localStorage).map(([k, v]) => [k, v.slice(0, 80)])), state: history.state, type: performance.getEntriesByType("navigation")[0]?.type }));

title("A round played, not saved yet, and Chrome killed in the background");
chrome("/play", { fresh: true }); await wait(9000);
let t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(3000); await t.see("first"); picture("first");
say("in", await begin(t)); await search(t, { most: 6 }); picture("round");
say("felt", await finish(t)); await wait(1500); await t.see("result"); picture("result"); say(await keeps(t));
t.close(); await kill();
t = await again("back after it was killed"); say(await where(t), await keeps(t));

title("In the middle of a round");
if ((await where(t)).stage !== "intro") { back(); await wait(1500); }
say("in", await begin(t)); await search(t, { most: 4 }); say(await where(t)); picture("middle");
t.close(); await kill();
t = await again("middle of a round, killed"); say(await where(t), await keeps(t));
await wait(2000); back(); await wait(2500); say("back once: in front", front()); picture("back-once");
process.exit(0);
