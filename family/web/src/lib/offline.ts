// Lets a round work without the internet, on this device: puts the service worker in place (web/sw.js), and tells it which
// language's voice to keep. Only the pages people practise with ask for it, once they're done with everything else.
import type { Lang } from "./lang";
import { spokenLines } from "./spoken";
import { voiceUrl } from "./voice";

type Saver = Navigator & { connection?: { saveData?: boolean } };

export function keepWorking(lang: Lang): void {
  // Someone who asked their phone to save data gets nothing they didn't ask for.
  if (!("serviceWorker" in navigator) || (navigator as Saver).connection?.saveData) return;
  const go = () => {
    navigator.serviceWorker.register("/sw.js").then(async () => {
      const { active } = await navigator.serviceWorker.ready;
      active?.postMessage({ voice: spokenLines(lang).map((w) => voiceUrl(lang, w)) });
    }).catch(() => { /* a private window, or no storage: online only */ });
  };
  const idle = () => window.setTimeout(go, 2500);
  if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
}
