// Random keys, ids and pairing codes. Only SHA-256 hashes of keys/tokens are stored.

export const PAIR_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b;
}

/** 32 random bytes, base64url (43 chars). Used for family keys and doctor share tokens. */
export function newSecret(): string {
  return base64url(randomBytes(32));
}

export const isSecret = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{43}$/.test(v);

export function newId(prefix: string): string {
  return prefix + "_" + base64url(randomBytes(9));
}

export async function sha256(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return base64url(new Uint8Array(d));
}

/** How many letters and numbers a code has after PETAL. Until 24 December 2026 it was four. */
const PAIR_LENGTH = 6, PAIR_LENGTH_OLD = 4;

/** What's kept for a new code: PETAL- and six from an alphabet without look-alikes (no 0/O, 1/I/L), so one of 887 million.
 *  Rejection sampling keeps it uniform. */
export function newPairCode(): string {
  let out = "";
  while (out.length < PAIR_LENGTH) {
    const [b] = randomBytes(1);
    if (b < 248) out += PAIR_ALPHABET[b % 31];
  }
  return "PETAL-" + out;
}

/** The same code the way the glasses show it and people read it out: "7K3 P9W", two threes and nothing else. With PETAL in
 *  front it would be wider than older Spectacles show, and there'd be more to read. One of the older codes, with four, stays
 *  as it was given out. */
export const shownPairCode = (code: string): string => code.replace(/^PETAL-(.{3})(.{3})$/, "$1 $2");
export const isOldPairCode = (code: string): boolean => code.length === "PETAL-".length + PAIR_LENGTH_OLD;

/** Accepts "7k3 p9w", "7K3P9W", "7K3-P9W", and the ones from before, "PETAL-7K3P" and "DIYA-7K3P"; returns the form that's
 *  kept, or null. */
export function normalizePairCode(input: string): string | null {
  const s = input.toUpperCase().replace(/[\s.\-–—_]/g, "").replace(/^(PETAL|DIYA)/, "");
  if (s.length !== PAIR_LENGTH && s.length !== PAIR_LENGTH_OLD) return null;
  for (const c of s) if (!PAIR_ALPHABET.includes(c)) return null;
  return "PETAL-" + s;
}
