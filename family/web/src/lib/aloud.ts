// Reads a page aloud, with a voice that lives on the device. A voice that lives somewhere else would be sent every word, so it's
// never used (`localService`). Where the device has none for the language of the page, there's nothing to press.

/** One breath: what's said, and the part of the page it stands in. */
export interface Breath { el: HTMLElement; say: string }

const PARTS = "h1, h2, h3, h4, p, li, dt, dd, tr, figcaption, summary";
/** Longer than this never goes out at once: some browsers fall silent in the middle of a long text, and don't say so. */
const MOST = 220;

/** A text in pieces that end where a sentence does. Only a sentence that's too long by itself is cut at a space. */
export function breaths(text: string): string[] {
  const out: string[] = [];
  for (const s of text.replace(/\s+/g, " ").trim().match(/.+?[.!?…:]+["”’)]*(?=\s|$)|.+$/g) ?? []) {
    let rest = s.trim();
    const last = out[out.length - 1];
    if (last && last.length + rest.length < MOST) { out[out.length - 1] = `${last} ${rest}`; continue; }
    while (rest.length > MOST) { const at = rest.lastIndexOf(" ", MOST), cut = at > 0 ? at : MOST; out.push(rest.slice(0, cut)); rest = rest.slice(cut).trim(); }
    if (rest) out.push(rest);
  }
  return out;
}

/** The words of a page in the order they're read. A row of a table is one part, cell after cell. What isn't printed isn't read, and
 *  neither is what only the eye needs (`data-quiet`: when it was checked, where it comes from). */
export function wordsOf(root: HTMLElement): Breath[] {
  const out: Breath[] = [], words = (el: Element) => (el.textContent ?? "").trim();
  for (const el of root.querySelectorAll<HTMLElement>(PARTS)) {
    if (el.closest(".no-print, nav, [hidden], [aria-hidden='true'], [data-quiet]") || (!el.matches("tr") && (el.closest("tr") || el.querySelector(PARTS)))) continue;
    const say = el.matches("tr") ? [...el.children].map(words).filter(Boolean).map((w) => (/[.!?…:]$/.test(w) ? w : `${w}.`)).join(" ") : words(el);
    for (const b of breaths(say)) out.push({ el, say: b });
  }
  return out;
}

/** The device's own voice for a language: a better-sounding one if it has been put there, else the one it uses itself. */
export function voiceFor(lang: string): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  const own = speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang);
  return own.find((v) => /premium|enhanced|natural/i.test(v.name)) ?? own.find((v) => v.default) ?? own[0] ?? null;
}

export interface Reading { pause: () => void; go: () => void; /** One part of the page back. */ back: () => void; stop: () => void }
/** Reads on until the end. `at` is told each part as it begins. Pausing stops the voice and remembers the place, because a real
 *  pause doesn't come back on every phone. */
export function read(list: Breath[], voice: SpeechSynthesisVoice, at: (el: HTMLElement) => void, end: () => void): Reading {
  let i = 0, turn = 0, going = false, now: SpeechSynthesisUtterance | null = null;
  const say = () => {
    const mine = ++turn, u = new SpeechSynthesisUtterance(list[i].say);
    now = u;                                                        // held here, or some browsers let go of it before it ends
    u.voice = voice; u.lang = voice.lang; u.rate = 0.95;
    const on = () => { if (mine !== turn) return; i++; if (i < list.length) say(); else { going = false; now = null; end(); } };
    u.onend = on;
    // The voice broke off by itself: another page is speaking, or the phone rang. The place is kept.
    u.onerror = (e) => { if (mine === turn && e.error !== "interrupted" && e.error !== "canceled") { going = false; end(); } };
    at(list[i].el);
    speechSynthesis.speak(u);
  };
  const hush = () => { turn++; going = false; now = null; speechSynthesis.cancel(); };
  const go = () => { if (going || !list.length) return; going = true; speechSynthesis.cancel(); say(); };
  go();
  return {
    pause: hush, go, stop: hush,
    back: () => {
      const here = list[i]?.el; let j = i;
      while (j > 0 && list[j - 1].el === here) j--;
      // At the very start of a part, back means the part before it.
      if (j === i && j > 0) { const before = list[j - 1].el; j--; while (j > 0 && list[j - 1].el === before) j--; }
      hush(); i = j; go();
    },
  };
}
