// The first look: does the page open in the iPhone's own Safari, and what does Safari say it can do?
import { Phone, say, wait, SITE } from "./phone.mjs";
const p = await new Phone().join(); say("joined");
p.open(`${SITE}/play`); await wait(9000); await p.shot("play-first");
for (const w of p.words(await p.tree())) say("  ", w);
await p.web(/\/play/);
say(await p.run(() => ({ ua: navigator.userAgent, secure: isSecureContext, gl: !!document.createElement("canvas").getContext("webgl2"), dpr: devicePixelRatio, screen: [screen.width, screen.height], sw: "serviceWorker" in navigator, wake: "wakeLock" in navigator, share: !!navigator.share, audioSession: !!navigator.audioSession, standalone: navigator.standalone })));
await p.where(); say(await p.state());
