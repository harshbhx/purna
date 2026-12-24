// TalkBack: is it there, does it start, and where does it say what it says?
import { chrome, front, glass, picture, say, screen, shell, wait } from "./phone.mjs";
const P = "com.google.android.marvin.talkback", dir = `/data/user_de/0/${P}/shared_prefs`;
say(shell(`dumpsys package ${P} | grep -E "versionName|TalkBackService" | head -5`));
chrome("/play", { fresh: true }); await wait(9000);
shell(`settings put secure enabled_accessibility_services ${P}/${P}.TalkBackService; settings put secure accessibility_enabled 1; settings put secure touch_exploration_enabled 1`);
await wait(9000); say("in front", front()); picture("talkback-first");
say(shell(`ls -la ${dir}; cat ${dir}/*.xml | head -60`));
shell("input keyevent 4"); await wait(1500); say("in front", front()); picture("after-back");
const { w, h } = screen();
shell("logcat -c");
for (let i = 0; i < 4; i++) { await glass.slide(w * 0.25, h * 0.6, w * 0.8, h * 0.6, 130); await wait(2500); }
picture("after-swipes");
say(shell("logcat -d | grep -iE 'talkback|tts|speech|utter' | cut -c1-260 | tail -60"));
process.exit(0);
