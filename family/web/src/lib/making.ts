// A page is made by asking Purna for it, and a weak line can swallow the answer: then there's a page with a round on it, and nobody has
// its key. So the key is chosen here, and written down before anybody asks. Asked again with the same one, Purna opens the same page
// (postPair in src/api.ts), however often it takes, and from whichever window of this browser.
import { newSecret, normalizePairCode } from "../../../src/lib/crypto";

/** What a page is made with: the number this browser goes by meanwhile, as glasses have one, and the key that will open it. */
export interface Making { device: string; key: string }
const KEY = "purna.making", MOST = 40;
/** For a browser that keeps nothing: it lasts while the page is open. */
let here: Record<string, Making> = {};

export const newDeviceId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
/** What a code from a headset or glasses goes by here, however it was typed. */
const codeOf = (typed: string) => { const code = normalizePairCode(typed); return code && `code ${code}`; };

function read(): Record<string, Making> {
  try { const kept = localStorage.getItem(KEY); return kept ? (JSON.parse(kept) as Record<string, Making>) : here; } catch { return here; }
}
function write(all: [string, Making][]): void {
  here = Object.fromEntries(all.slice(-MOST));
  try { if (all.length) localStorage.setItem(KEY, JSON.stringify(here)); else localStorage.removeItem(KEY); } catch { /* it lasts while the page is open */ }
}

/** What the page is made with that begins with this round, or that this code opens: the same one every time it's asked. */
export function makingOf(what: string): Making {
  const all = read(), had = all[what] ?? { device: newDeviceId(), key: newSecret() };
  if (!all[what]) write([...Object.entries(all), [what, had]]);
  return had;
}
/** Its page is there, and its key is kept where it belongs. */
export const isMade = (what: string): void => { const all = read(); if (all[what]) write(Object.entries(all).filter(([k]) => k !== what)); };
export const forgetMaking = (): void => write([]);

/** The key a code was sent with. None for something that can't be a code. */
export const keyFor = (typed: string): string | undefined => { const code = codeOf(typed); return code ? makingOf(code).key : undefined; };
export const codeOpened = (typed: string): void => { const code = codeOf(typed); if (code) isMade(code); };
/** A code was typed here and no answer came: the key it was sent with. Its page may be there all the same. */
export const unanswered = (): string | null => Object.entries(read()).reverse().find(([k]) => k.startsWith("code "))?.[1].key ?? null;
