// What does a tab still know after Android has closed Chrome? Five ways to keep something, each written while the page is looked at ("open")
// and in the moment it's left ("hidden"), and Chrome closed a while later.
import { chrome, home, say, shell, Tab, title, wait } from "./phone.mjs";
import { pids } from "./player.mjs";
chrome("/offline", { fresh: true }); await wait(8000);
for (const [name, after, how] of [["left, and closed 3 s later", 3000, "kill"], ["left, and closed 40 s later", 40000, "kill"], ["left, and closed 25 s later the way Android does it", 25000, "am"]]) {
  title(name);
  let t = await Tab.open();
  await t.run((name) => {
    const put = (when) => { sessionStorage.setItem(`p.${when}`, name); localStorage.setItem(`p.${when}`, name); history.replaceState({ ...history.state, [when]: name, big: "x".repeat(60000) }, ""); document.cookie = `p_${when}=${encodeURIComponent(name)}`; };
    put("open"); window.name = name; document.addEventListener("visibilitychange", () => { if (document.hidden) put("hidden"); });
  }, name);
  await wait(1500); t.close(); home(); await wait(after);
  say("processes", pids().length); if (how === "am") { shell("am kill com.android.chrome"); await wait(1500); say("after am kill", pids().length); } if (pids().length > 1) shell("kill -9 $(pidof com.android.chrome)"); await wait(1500); say("left", pids().length);
  shell("am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.MAIN -c android.intent.category.LAUNCHER"); await wait(6000);
  t = await Tab.open(/localhost:8799/, 40); await wait(1500);
  say(await t.run(() => { const s = { ...history.state }; const big = s.big?.length; delete s.big; return { session: { ...sessionStorage }, local: { open: localStorage.getItem("p.open"), hidden: localStorage.getItem("p.hidden") }, state: s, big, name: window.name, cookie: decodeURIComponent(document.cookie), type: performance.getEntriesByType("navigation")[0]?.type, id: performance.getEntriesByType("navigation")[0]?.activationStart }; }));
  t.close();
}
process.exit(0);
