// A code from glasses, typed in: it's used up the moment it arrives, and what comes back is the only key to the page it made. On a weak
// line that answer gets lost. So this page names the key itself, and asks for the same one again whenever the same code is typed: then
// it gets the same answer (postPair in src/api.ts). It waits in this tab, which outlives a reload, until the page has opened.
import { newSecret, normalizePairCode } from "../../../src/lib/crypto";
import { api } from "./api";

const KEY = "purna.pairing";
/** For a browser that keeps nothing: it lasts while the page is open. */
let held: { code: string; key: string } | null = null;
const waiting = () => { try { return (JSON.parse(sessionStorage.getItem(KEY) ?? "null") as typeof held) ?? held; } catch { return held; } };

/** Opens the page this code stands for, and gives back the key to it. */
export async function pairWith(typed: string, name: string): Promise<string> {
  const code = normalizePairCode(typed) ?? typed, before = waiting(), mine = before?.code === code ? before : { code, key: newSecret() };
  held = mine;
  try { sessionStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* private mode */ }
  // The key in the answer, and never this one: a server from before 25 December 2026 makes its own.
  const { familyKey } = await api<{ familyKey: string }>("/pair", { method: "POST", body: { code: typed, name, key: mine.key } });
  held = null;
  try { sessionStorage.removeItem(KEY); } catch { /* it was never there */ }
  return familyKey;
}
