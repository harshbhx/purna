// Letters and everything else as large as Android makes them, bold, dark, with nothing moving: a whole round, and the main pages.
import { back, chrome, link, picture, say, screen, shell, Tab, title, wait } from "./phone.mjs";
import { covered, size } from "./checks.mjs";
import { begin, finish, search, until, where } from "./player.mjs";
const density = Number([...shell("wm density").matchAll(/(\d+)/g)].pop()[1]), WAYS = JSON.parse(process.env.WAYS ?? '["font 1.3","font 2.0","large","large font 2.0","bold dark calm"]');
const set = (way) => {
  shell(`settings put system font_scale ${/font ([\d.]+)/.exec(way)?.[1] ?? 1.0}; settings put secure font_weight_adjustment ${/bold/.test(way) ? 300 : 0}; cmd uimode night ${/dark/.test(way) ? "yes" : "no"}`);
  shell(/large/.test(way) ? `wm density ${Math.round(density * 1.3)}` : "wm density reset");
  for (const k of ["animator_duration_scale", "transition_animation_scale", "window_animation_scale"]) shell(`settings put global ${k} ${/calm/.test(way) ? 0 : 1}`);
};
for (const way of WAYS) {
  title(way); set(way); await wait(2500);
  const tag = way.replace(/\W+/g, "-");
  try {
    chrome("/play", { fresh: true }); await wait(9000);
    const t = await Tab.open(); await until(t, (w) => w.stage === "intro"); await wait(1500);
    const look = async (what) => { await wait(500); picture(`${tag}-${what}`); const bad = await t.run(covered); say(`${what}:`, bad.length ? bad : "nothing covered"); };
    say(await t.run(size)); await look("start");
    await t.run(() => scrollTo(0, 1e5)); await look("start-end"); await t.run(() => scrollTo(0, 0));
    await t.tap("#play-settings"); await wait(1200); await look("settings"); back(); await wait(900);
    await t.tap("#play-start"); await until(t, (w) => w.stage === "practice"); await wait(800); await look("lesson");
    await t.tap("#play-skip"); await until(t, (w) => w.stage === "task"); await wait(900); await look("round");
    await search(t, { most: 5 }); await t.tap("#play-pause"); await wait(900); await look("pause");
    await t.tap("#play-finish"); await until(t, (w) => w.stage === "feel"); await wait(900); await look("question");
    await t.tap("#comfort-fine"); await wait(2500); await look("flower");
    await t.tap("#save-open"); await wait(1200); await look("save");
    await t.tap("#save input:not([type=checkbox])"); await wait(2500); await look("save-typing");
    t.close();
    for (const p of (process.env.PAGES ?? "/ /families /family /family#example /doctor#demo").split(" ")) { link(p); await wait(5000); const t = await Tab.open(); const name = p.replace(/\W+/g, "-"); await wait(1500); picture(`${tag}-page${name}`); say(p, await t.run(covered)); await t.run(() => scrollTo(0, innerHeight * 0.9)); await wait(700); say(p, "further down", await t.run(covered)); t.close(); }
  } catch (e) { say("stopped:", String(e.message ?? e).slice(0, 300)); picture(`${tag}-stopped`); }
}
set("");
process.exit(0);
