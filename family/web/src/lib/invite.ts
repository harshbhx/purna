// An invite on its way in. The link has the key to a family's page, and this device may have a page already, often with the
// only key to it. So the link's key waits here, for this tab alone, until its page has opened or somebody has said no.
import { getKey, takeFragment } from "./api";
import { takeHome } from "./home-app";

const KEY = "purna.invite";
/** For a browser that keeps nothing: it lasts while the page is open. */
let held: string | null = null;

/** False when this browser won't keep it from one page to the next. */
export function holdInvite(k: string): boolean {
  try { sessionStorage.setItem(KEY, k); held = null; return true; } catch { held = k; return false; }
}
export function heldInvite(): string | null {
  try { return held ?? sessionStorage.getItem(KEY); } catch { return held; }
}
export function dropInvite(): void {
  held = null;
  try { sessionStorage.removeItem(KEY); } catch { /* it was never there */ }
}
/** The invite in the address, or the one that was waiting, or the page that this app on the home screen was made for. None when it's for
 *  the page this device has already. */
export function takeInvite(): string | null {
  const home = takeHome(), k = takeFragment("k") ?? heldInvite() ?? home;
  if (!k || k === getKey()) { dropInvite(); return null; }
  holdInvite(k);
  return k;
}
/** The way from here to the family's page. A browser that keeps nothing from one page to the next takes the key along in the part of the
 *  address that's never sent, and the page takes it out again at once. Without it the only key there is would stay behind. */
export const wayIn = (): string => (held ? `/family#k=${held}` : "/family");
