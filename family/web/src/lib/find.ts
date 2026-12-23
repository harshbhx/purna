// The search over the help pages and the guides. Everything happens on this device: the words are one file that's fetched
// when someone starts to type, and what they type goes nowhere.
import type { Findable } from "./reading";

export interface Hit { path: string; page: string; heading: string | null; guide: boolean; /** The words around the match: before it, the match, after it. */ bit: [string, string, string] }

/** What people type, and what the pages call it. */
const SAME: Record<string, string[]> = {
  cost: ["free"], price: ["free"], pay: ["free"], money: ["free"], erase: ["delete"], remove: ["delete"], doctor: ["therapist"], sound: ["bell"], audio: ["bell"], noise: ["bell"],
  headset: ["quest"], vr: ["headset"], ar: ["glasses"], fall: ["safe"], wife: ["family"], husband: ["family"], phone: ["phone"], login: ["family link", "account"], password: ["key", "account"], signin: ["family link"], gdpr: ["rights"], cookies: ["cookies"], hipaa: ["privacy"],
};
/** Words that say nothing about what someone is looking for, so "why does he only eat half his plate" is about eating half a plate. */
const SMALL = new Set("a an and any are at be been but by can could did do does doesn't for from get gets had has have he her hers him his how i if in is isn't it its me my no not of on or our she should so that the their them then there they this to was we what when where which who why will with won't would you your".split(" "));
/** "eats", "eating" and "eat" are one word to someone searching, and so are "drive" and "driving". */
const root = (t: string) => { const short = t.replace(/(?:ing|ies|ied|ed|es|s|e)$/, ""); return short.length > 2 ? short : t; };
const flat = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function find(list: Findable[], typed: string, limit = 8): Hit[] {
  const all = flat(typed).split(/[^a-z0-9'+]+/).filter((t) => t.length > 1), telling = all.filter((t) => !SMALL.has(t)), asked = telling.length ? telling : all;
  if (!asked.length) return [];
  const ways = asked.map((t) => [...new Set([t, root(t), ...(SAME[t] ?? SAME[root(t)] ?? [])])]);
  const small = all.filter((t) => SMALL.has(t)), mayMiss = Math.floor(asked.length / 2);          // half of the words needn't be there
  /** Whether a word is in there: 1 as it stands or nearly ("eat" in "eats"), less as the start of a longer one ("quest" in "questions"). */
  const has = (hay: string, t: string) => {
    let most = 0;
    for (let i = hay.indexOf(t); i >= 0 && most < 1; i = hay.indexOf(t, i + 1)) {
      if (i > 0 && /[a-z0-9]/.test(hay[i - 1])) continue;
      const rest = /^[a-z0-9']*/.exec(hay.slice(i + t.length))![0].length;
      most = Math.max(most, rest < 4 ? 1 : 0.5);
    }
    return most;
  };
  const scored = list.map((row, i) => {
    const [, page, heading, body, keywords] = row, h = flat(heading ?? ""), p = flat(page), k = flat(keywords), b = flat(body);
    let score = 0, seen = "", missed = 0;
    for (const way of ways) {
      let best = 0;
      way.forEach((t, w) => {
        const s = 9 * has(h, t) + (heading ? 2 : 10) * has(p, t) + 6 * has(k, t) + 2 * has(b, t);
        if (s > best) { best = s - w; if (has(b, t)) seen ||= t; }
      });
      if (!best && ++missed > mayMiss) return null;
      score += best || -3;
    }
    if (row[0].startsWith("/docs/glossary#")) score -= 7;         // what a word means comes after what to do about it
    if (missed < asked.length && small.length) { const name = ` ${flat(heading ?? page).replace(/[^a-z0-9']+/g, " ")} `; for (const t of small) if (name.includes(` ${t} `)) score += 0.6; }
    return { row, score, seen, i };
  }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score || a.i - b.i).filter((x, _, all) => x.score > all[0].score * 0.4);
  // One page can match in many places: its best two are enough, so the list stays varied.
  const from = new Map<string, number>(), out: Hit[] = [];
  for (const { row: [path, page, heading, body], seen } of scored) {
    const home = path.split("#")[0], n = from.get(home) ?? 0;
    if (n >= 2) continue;
    from.set(home, n + 1);
    out.push({ path, page, heading, guide: path.startsWith("/guides/"), bit: around(body, seen) });
    if (out.length === limit) break;
  }
  return out;
}

/** A line of the text with the match in the middle of it. */
function around(body: string, t: string): Hit["bit"] {
  const at = t ? flat(body).indexOf(t) : -1;
  if (at < 0) return [clip(body, 0, 110), "", ""];
  const from = Math.max(0, at - 44), a = from ? body.indexOf(" ", from) + 1 : 0;
  return [(a ? "… " : "") + body.slice(a, at), body.slice(at, at + t.length), clip(body, at + t.length, at + t.length + 74)];
}
function clip(s: string, from: number, to: number): string {
  if (s.length <= to) return s.slice(from);
  const cut = s.lastIndexOf(" ", to);
  return s.slice(from, cut > from ? cut : to) + " …";
}
