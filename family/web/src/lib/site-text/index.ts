// The public pages' words. English ships with the page; the other languages load only for people who read them.
import type { Lang } from "@/lib/lang";
import { en } from "./en";
import type { SiteText } from "./types";

export type { DeviceId, SiteText } from "./types";
export { DEVICE_IDS } from "./types";

const LOADERS: Record<Exclude<Lang, "en">, () => Promise<SiteText>> = {
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  pt: () => import("./pt").then((m) => m.pt),
  hi: () => import("./hi").then((m) => m.hi),
};

/** The words in a language; English if that file can't be fetched (offline, or a deploy in between). */
export async function loadText(lang: Lang): Promise<{ lang: Lang; text: SiteText }> {
  if (lang === "en") return { lang, text: en };
  try { return { lang, text: await LOADERS[lang]() }; } catch { return { lang: "en", text: en }; }
}
export { en };
