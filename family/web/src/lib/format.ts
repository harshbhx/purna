const DAY = 86400000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

type L = "en" | "hi" | "gu" | "es" | "fr" | "pt";
const loc = (lang?: L) => (lang === "hi" || lang === "gu" ? `${lang}-IN` : !lang || lang === "en" ? undefined : lang);
const TODAY: Record<L, [string, string]> = { en: ["Today", "Yesterday"], hi: ["आज", "कल"], gu: ["આજે", "ગઈ કાલે"], es: ["Hoy", "Ayer"], fr: ["Aujourd’hui", "Hier"], pt: ["Hoje", "Ontem"] };

/** Dates in the chosen language (Hindi and Gujarati the Indian way); English uses the browser's own locale. */
export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }, lang?: L): string {
  return new Date(iso).toLocaleDateString(loc(lang), opts);
}

export function fmtWhen(iso: string, lang?: L): string {
  const d = new Date(iso);
  const lc = loc(lang);
  const days = Math.round((startOfDay(new Date()) - startOfDay(d)) / DAY);      // the day the clocks change has 23 hours, or 25
  const time = d.toLocaleTimeString(lc, { hour: "numeric", minute: "2-digit" });
  const [today, yesterday] = TODAY[lang ?? "en"];
  if (days === 0) return today + ", " + time;
  if (days === 1) return yesterday + ", " + time;
  return d.toLocaleDateString(lc, { weekday: "short", day: "numeric", month: "short" }) + ", " + time;
}

/** The time of day alone, for rounds of one day. */
export const fmtTime = (iso: string): string => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

export const daysSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / DAY;
export const pct = (x: number | null | undefined) => (x === null || x === undefined ? "–" : Math.round(x * 100) + "%");
/** A number to `d` places, with a real minus, and never "−0.00". */
export const fix = (x: number | null | undefined, d = 2) => { if (x === null || x === undefined) return "–"; const t = Number(x).toFixed(d); return Number(t) === 0 ? t.replace("-", "") : t.replace("-", "−"); };
/** The same with a plus above zero, for a change or a side. Nothing in front of a zero. */
export const signed = (x: number | null | undefined, d = 2) => { const t = fix(x, d); return /^[\d.]+$/.test(t) && Number(t) > 0 ? `+${t}` : t; };
export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
