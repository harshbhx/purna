const DAY = 86400000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

type L = "en" | "hi" | "es" | "fr" | "pt";
const loc = (lang?: L) => (lang === "hi" ? "hi-IN" : !lang || lang === "en" ? undefined : lang);
const TODAY: Record<L, [string, string]> = { en: ["Today", "Yesterday"], hi: ["आज", "कल"], es: ["Hoy", "Ayer"], fr: ["Aujourd’hui", "Hier"], pt: ["Hoje", "Ontem"] };

/** Dates in the chosen language ("hi" the Indian Hindi way); English uses the browser's own locale. */
export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }, lang?: L): string {
  return new Date(iso).toLocaleDateString(loc(lang), opts);
}

export function fmtWhen(iso: string, lang?: L): string {
  const d = new Date(iso);
  const lc = loc(lang);
  const days = Math.floor((startOfDay(new Date()) - startOfDay(d)) / DAY);
  const time = d.toLocaleTimeString(lc, { hour: "numeric", minute: "2-digit" });
  const [today, yesterday] = TODAY[lang ?? "en"];
  if (days === 0) return today + ", " + time;
  if (days === 1) return yesterday + ", " + time;
  return d.toLocaleDateString(lc, { weekday: "short", day: "numeric", month: "short" }) + ", " + time;
}

export const daysSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / DAY;
export const pct = (x: number | null | undefined) => (x === null || x === undefined ? "–" : Math.round(x * 100) + "%");
export const fix = (x: number | null | undefined, d = 2) => (x === null || x === undefined ? "–" : Number(x).toFixed(d).replace("-", "−"));
export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
