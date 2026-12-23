// Another language's words for the family's page, a round, a headset and watching along. They're one file for each language, and
// it's fetched only when somebody reads Purna in that language: until then, and if it can't be fetched, there's English.
import { ALONG } from "../along-text";
import { GRAMMAR, STRINGS } from "../i18n";
import type { Lang } from "../lang";
import { PLAY } from "../play-text";
import { XR_TEST } from "../xr-test-text";
import { XR } from "../xr-text";

const LOADERS = { es: () => import("./es"), fr: () => import("./fr"), pt: () => import("./pt"), hi: () => import("./hi"), gu: () => import("./gu") };

/** Fetches a language and puts its words in their places. A page does this before it changes its language (components/site). */
export async function learn(l: Lang): Promise<void> {
  if (l === "en" || GRAMMAR[l]) return;
  const w = await LOADERS[l]();
  STRINGS[l] = { ...STRINGS.en, ...w.family };
  PLAY[l] = { ...PLAY.en, ...w.play };
  GRAMMAR[l] = w.grammar; ALONG[l] = w.along; XR[l] = w.xr; XR_TEST[l] = w.xrTest;
}
