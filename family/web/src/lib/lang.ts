// Which language to show. Purna opens in English for everyone; another language comes only when someone asks for it, and
// then this device remembers. Kept apart from the words themselves (lib/i18n for the family's screens, lib/site-text for the
// public pages), so a page that only needs to know the language stays small.
export type Lang = "en" | "es" | "fr" | "pt" | "hi";
/** The languages offered: each in its own words, and in English for the person helping. */
export const LANGS: { code: Lang; name: string; english: string }[] = [
  { code: "en", name: "English", english: "English" },
  { code: "es", name: "Español", english: "Spanish" },
  { code: "fr", name: "Français", english: "French" },
  { code: "pt", name: "Português", english: "Portuguese" },
  { code: "hi", name: "हिन्दी", english: "Hindi" },
];
const KEY = "purna.lang";
const known = (v: string | null): Lang | null => (LANGS.some((l) => l.code === v) ? (v as Lang) : null);

/** The language the visitor asked for, in this link (?lang=es) or on an earlier visit; null if they never did. */
export function chosenLang(): Lang | null {
  if (typeof location === "undefined") return null;
  const here = known(new URLSearchParams(location.search).get("lang"));
  if (here) return here;
  try { return known(localStorage.getItem(KEY)); } catch { return null; }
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
export function saveLang(l: Lang): void {
  try { localStorage.setItem(KEY, l); } catch { /* private mode: the choice lasts this visit */ }
  if (typeof document !== "undefined") document.documentElement.lang = l;
}
