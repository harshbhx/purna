// The words of the pages families read. English ships with the page; another language loads only when someone asks for it.
import type { Lang } from "@/lib/lang";
import { en } from "./en";
import type { SiteText } from "./types";

export type { DeviceId, GoneId, SignId, SiteText } from "./types";
export { DEVICE_IDS, GONE_IDS, SIGN_IDS } from "./types";

const LOADERS: Record<Exclude<Lang, "en">, () => Promise<SiteText>> = {
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  pt: () => import("./pt").then((m) => m.pt),
  hi: () => import("./hi").then((m) => m.hi),
  gu: () => import("./gu").then((m) => m.gu),
};

/** The words in a language; English if that file can't be fetched (offline, or a deploy in between). `learn`: what else the page
 *  needs before it can speak it (lib/words/learn.ts). It's both or neither, so no page speaks two languages at once. */
export async function loadText(lang: Lang, learn?: (l: Lang) => Promise<void>): Promise<{ lang: Lang; text: SiteText }> {
  if (lang === "en") return { lang, text: en };
  try { const [text] = await Promise.all([LOADERS[lang](), learn?.(lang)]); return { lang, text }; } catch { return { lang: "en", text: en }; }
}
export { en };
