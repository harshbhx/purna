// The first look: does the page open, and in what.
import { chrome, front, picture, say, Tab, wait, words } from "./phone.mjs";
chrome("/play", { fresh: true });
await wait(9000); say("front", front());
picture("first");
for (const w of words()) say("   ", w);
const t = await Tab.open();
say("dots", await t.run(() => devicePixelRatio), "secure", await t.run(() => isSecureContext));
await t.see("play");
await wait(4000); picture("play"); await t.see("play");
process.exit(0);
