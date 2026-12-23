// Better lines somebody writes on /words. They stay on the device until that person copies them or sends them by email:
// Purna has no place of its own to put them, and it doesn't need one.
import type { Part } from "./every-word";
import { LANGS, type Lang } from "./lang";

/** `better`: a line's place, with the words Purna says now and the ones somebody would rather hear. `done`: parts gone through. */
export interface Kept { better: Record<string, { now: string; mine: string }>; done: string[] }
const KEY = (l: Lang) => `purna.words.${l}`;
const NONE: Kept = { better: {}, done: [] };

export function readKept(l: Lang): Kept {
  try {
    const k = JSON.parse(localStorage.getItem(KEY(l)) || "{}") as Partial<Kept>;
    return { better: { ...k.better }, done: Array.isArray(k.done) ? k.done : [] };
  } catch { return NONE; }
}
/** False when this browser won't keep it (private browsing): it's still there until the page closes. */
export function keep(l: Lang, k: Kept): boolean {
  try {
    if (Object.keys(k.better).length || k.done.length) localStorage.setItem(KEY(l), JSON.stringify(k)); else localStorage.removeItem(KEY(l));
    return true;
  } catch { return false; }
}

/** What's sent: each line in English, as it is now, and as it should be. Plain text, to paste anywhere. */
export function asText(l: Lang, k: Kept, parts: Part[]): string {
  const lines = parts.flatMap((p) => p.lines).filter((x) => k.better[x.id]), name = LANGS.find((x) => x.code === l)!.english;
  const through = parts.filter((p) => k.done.includes(p.id)).map((p) => p.h);
  return [
    `Purna in ${name}: ${lines.length} better ${lines.length === 1 ? "line" : "lines"}`,
    ...(through.length ? [`Gone through: ${through.join(", ")}`] : []),
    ...lines.map((x, i) => `\n${i + 1}. ${x.id}\nEnglish: ${x.en}\nNow: ${k.better[x.id].now}\nBetter: ${k.better[x.id].mine}`),
  ].join("\n");
}
