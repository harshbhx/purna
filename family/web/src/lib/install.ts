// Purna on the home screen, like any other app: what this browser can do about it. Chrome and Samsung's browser offer it
// themselves, and hand the page a button; on an iPhone it's two taps in Safari's Share menu, which a page can only describe.
import { useEffect, useState } from "react";

/** "ask": there's a button for it. "ios": the person does it, in the Share menu. "on": it's there already. */
export type InstallWay = "ask" | "ios" | "on" | null;
interface Offer extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }

let offer: Offer | null = null, added = false;
const TOLD = "purna:install", tell = () => window.dispatchEvent(new Event(TOLD));
if (typeof window !== "undefined") {
  // The browser says this once, early, and only wants to hear back after a press.
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as Offer; tell(); });
  window.addEventListener("appinstalled", () => { offer = null; added = true; tell(); });
}

export function installWay(nav: Pick<Navigator, "userAgent" | "maxTouchPoints"> & { standalone?: boolean } = navigator): InstallWay {
  if (added || nav.standalone || window.matchMedia("(display-mode: standalone)").matches) return "on";
  if (offer) return "ask";
  const apple = /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  // Other browsers on an iPhone have the same Share menu, but not all of them this line in it.
  return apple && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(nav.userAgent) ? "ios" : null;
}

export function useInstall(): { way: InstallWay; add: () => void } {
  const [way, setWay] = useState<InstallWay>(() => installWay());
  useEffect(() => {
    const look = () => setWay(installWay());
    window.addEventListener(TOLD, look);
    return () => window.removeEventListener(TOLD, look);
  }, []);
  return {
    way,
    add: () => {
      const o = offer;
      if (!o) return;
      void o.prompt().then(() => o.userChoice).then((c) => { offer = null; if (c.outcome === "accepted") added = true; tell(); }, () => { /* the browser changed its mind */ });
    },
  };
}
