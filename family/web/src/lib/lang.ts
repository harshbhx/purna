// Which language to show, and remembering the choice. Kept apart from the words themselves (lib/i18n for the family's
// screens, lib/site-text for the public pages), so a page that only needs to know the language stays small.
export type Lang = "en" | "es" | "fr" | "pt" | "hi";
/** The languages offered, each named in its own language. */
export const LANGS: { code: Lang; name: string }[] = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "pt", name: "Português" },
  { code: "hi", name: "हिन्दी" },
];
const KEY = "purna.lang";

/** The language to show: the visitor's own choice, else the browser's if Purna speaks it, else English. */
export function getLang(): Lang {
  const chosen = chosenLang();
  if (chosen) return chosen;
  const b = browserLang();
  return b === null || b === "other" ? "en" : b;
}
/** The language the visitor picked on an earlier visit, or null if they never picked one. */
export function chosenLang(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "en" || v === "hi" || v === "es" || v === "fr" || v === "pt" ? v : null;
  } catch { return null; }
}
/** The browser's first preferred language that Purna speaks; "other" for a language it doesn't, null for English. */
export function browserLang(langs: readonly string[] = typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language]): Lang | "other" | null {
  for (const raw of langs) {
    const base = raw.toLowerCase().split("-")[0];
    if (base === "en") return null;
    if (base === "es" || base === "fr" || base === "pt" || base === "hi") return base;
  }
  return langs.length ? "other" : null;
}
export function saveLang(l: Lang): void {
  try { localStorage.setItem(KEY, l); } catch { /* private mode: the choice lasts this visit */ }
  if (typeof document !== "undefined") document.documentElement.lang = l;
}
