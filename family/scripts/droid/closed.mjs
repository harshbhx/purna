// Chrome closed only once Android itself would: `am kill` leaves alone whatever isn't safe to close yet. A round that isn't saved, five times.
import { chrome, home, picture, say, shell, Tab, title, wait } from "./phone.mjs";
import { begin, finish, pids, search, until, where } from "./player.mjs";
chrome("/play", { fresh: true }); await wait(9000); let t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(2500);
for (let i = 1; i <= 5; i++) {
  title(`time ${i}`);
  await begin(t, { lesson: "skip" }); await search(t, { most: 2 + i }); await finish(t); await wait(i === 1 ? 300 : 1500);
  const had = await t.run(() => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]").length), noted = await t.run(() => !!history.state?.tab?.includes("purna.played")); t.close();
  home(); const t0 = Date.now(); let left = 9; for (let k = 0; k < 40 && left > 1; k++) { await wait(1500); shell("am kill com.android.chrome"); await wait(400); left = pids().length; }
  say(`Android let go of it after ${((Date.now() - t0) / 1000).toFixed(0)} s, ${left} left`);
  shell("am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.MAIN -c android.intent.category.LAUNCHER"); await wait(6500); t = await Tab.open(/localhost:8799/, 40); await until(t, (w) => w.stage === "intro"); await wait(1500);
  const has = await t.run(() => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]").length), line = await t.run(() => document.querySelector("#play-unsaved")?.innerText.replace(/\n/g, " ") ?? "");
  say(has === had && line ? "ok" : "NOT RIGHT", `${had} rounds in the tab, written down: ${noted}; back with ${has}: "${line}"`);
}
picture("back"); process.exit(0);
