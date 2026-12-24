// Everything a robot leaves to chance comes from one number, so the same seed does the same things again; and what it types is what
// people type: the names families use, a name in another alphabet, forty letters, nothing but spaces.
export interface Dice {
  /** From 0 up to 1. */
  next(): number;
  /** One of these. */
  of<T>(list: readonly T[]): T;
  /** A whole number from a to b, both included. */
  int(a: number, b: number): number;
  /** True this often. */
  odds(p: number): boolean;
  /** One of these, by weight. Null when none has any. */
  by<T>(list: readonly (readonly [T, number])[]): T | null;
}

export function dice(seed: number): Dice {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    next,
    of: (list) => list[Math.floor(next() * list.length)],
    int: (from, to) => from + Math.floor(next() * (to - from + 1)),
    odds: (p) => next() < p,
    by: (list) => {
      let at = next() * list.reduce((n, [, w]) => n + Math.max(0, w), 0);
      for (const [x, w] of list) if (w > 0 && (at -= w) < 0) return x;
      return list.find(([, w]) => w > 0)?.[0] ?? null;
    },
  };
}

export const NAMES = ["Nani", "Papa", "José", "ba 🙂", "Dada-ji", "O’Brien", "Mum", "નાની", "नाना जी", "سعيد", "אבא", "<b>x</b>", "Zoë", "Ana María", "P-07", "x".repeat(40), "Anne-Sophie de la Tour d’Auv", "   ", "0", "null"] as const;
export const NOTES = ["Good effort. Two rounds on Friday.", "Turn the plate at lunch 🙂\nand say where the bread is.", "a", "   ", "<script>alert(1)</script>", "बहुत अच्छा", "x".repeat(1000)] as const;
export const CODES = ["7K3 P9W", "7k3p9w", "AAA AAA", "hello", "DIYA-7K3P", "", "PETAL 7K3 P9W"] as const;
export const LETTERS = ["AAAAAA", "abc def", "OOOOOO", "ZZ", "purna"] as const;
