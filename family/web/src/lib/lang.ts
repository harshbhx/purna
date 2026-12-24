// Which language to show. Purna opens in English for everyone; another language comes only when someone asks for it, and
// then this device remembers. Kept apart from the words themselves (lib/i18n for the family's screens, lib/site-text for the
// public pages), so a page that only needs to know the language stays small.
export type Lang = "en" | "es" | "fr" | "pt" | "hi" | "gu";
/** The languages offered: each in its own words, and in English for the person helping. */
export const LANGS: { code: Lang; name: string; english: string }[] = [
  { code: "en", name: "English", english: "English" },
  { code: "es", name: "Español", english: "Spanish" },
  { code: "fr", name: "Français", english: "French" },
  { code: "pt", name: "Português", english: "Portuguese" },
  { code: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "gu", name: "ગુજરાતી", english: "Gujarati" },
];
const KEY = "purna.lang";
const known = (v: string | null): Lang | null => (LANGS.some((l) => l.code === v) ? (v as Lang) : null);

/** /hi and /gu/for-families are in that language (scripts/languages.ts makes them). Any other page is asked with ?lang=hi. */
const OWN = /^\/(hi|gu)(?=\/|$)/;
const inLink = (): Lang | null => (typeof location === "undefined" ? null : known(OWN.exec(location.pathname)?.[1] ?? new URLSearchParams(location.search).get("lang")));

/** The language the visitor asked for: in this link (?lang=es), earlier in this visit, or on an earlier one. Null if they
 *  never did. */
export function chosenLang(): Lang | null {
  if (typeof location === "undefined") return null;
  const here = inLink();
  if (here) return here;
  try { return known(sessionStorage.getItem(KEY)) ?? known(localStorage.getItem(KEY)); } catch { return null; }
}
/** A link in a language keeps it for the whole visit, so the next page speaks it too; and for good on a device where nobody
 *  has chosen one. */
export function keepLinkLang(): void {
  const here = inLink();
  if (!here) return;
  try {
    sessionStorage.setItem(KEY, here);
    if (!known(localStorage.getItem(KEY))) localStorage.setItem(KEY, here);
  } catch { /* private mode: it lasts this page */ }
}
/** The language to show: the visitor's own choice, else English. The browser's settings never decide. */
export const getLang = (): Lang => chosenLang() ?? "en";

/** The browser's first preferred language that Purna speaks, so the language menu can put it on top; null for English or
 *  for one Purna doesn't speak yet. */
export function browserLang(langs: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language]): Lang | null {
  for (const raw of langs) {
    const base = raw.toLowerCase().split("-")[0];
    if (base === "en") return null;
    const l = known(base);
    if (l) return l;
  }
  return null;
}
/** Their own choice, from the menu. It counts for more than the link they came by, so that leaves the address. */
export function saveLang(l: Lang): void {
  try { localStorage.setItem(KEY, l); sessionStorage.removeItem(KEY); } catch { /* private mode: the choice lasts this page */ }
  if (inLink()) {
    const u = new URL(location.href);
    u.searchParams.delete("lang");
    history.replaceState(history.state, "", (u.pathname.replace(OWN, "") || "/") + u.search + u.hash);
  }
  if (typeof document !== "undefined") document.documentElement.lang = l;
}
