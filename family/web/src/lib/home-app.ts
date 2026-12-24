// Purna as an app of its own on an iPhone, an iPad or a Mac: on the home screen, or in the Dock. Such an app has a memory of its own,
// apart from Safari's (webkit.org/tracking-prevention), so it opens without the family's page that Safari has. All that goes with it is
// the address it opens with. So where this device has a family's page, that address carries its key (lib/point-home.ts), in the part
// after the #, which is never sent to a server. The app takes it from there the first time, and from then on it has it by itself.
// It's also where a key lasts: Safari clears what a website keeps after seven days without a visit, and an app isn't counted with it.
import { getKey, takeFragment } from "./api";

/** The page this app was signed out of. Its icon goes on naming that key, and it isn't to be taken twice. */
const LEFT = "purna.left", mark = (k: string) => k.slice(0, 8);

/** Purna is open as an app, and not in a tab of a browser. */
export const asApp = (): boolean => (navigator as { standalone?: boolean }).standalone === true || !!window.matchMedia?.("(display-mode: standalone)").matches;
const SAFARI = /Version\/[\d.]+.* Safari\//, ELSE = /Chrome|Chromium|Android/;
/** Safari, and any browser on an iPhone or an iPad, because those are Safari underneath. */
export const onSafari = (ua: string = navigator.userAgent): boolean => /iPhone|iPad|iPod/.test(ua) || (SAFARI.test(ua) && !ELSE.test(ua));
/** Safari by its own name, in a tab: it clears what a website keeps there after seven days without a visit. */
export const inSafari = (ua: string = navigator.userAgent): boolean => SAFARI.test(ua) && !ELSE.test(ua) && !/CriOS/.test(ua) && !asApp();

/** The key this app was made with, if it has no page yet and wasn't signed out of that one. It leaves the address either way. */
export function takeHome(): string | null {
  const k = takeFragment("home");
  if (!k || getKey()) return null;
  try { return localStorage.getItem(LEFT) === mark(k) ? null : k; } catch { return k; }
}
/** Signed out of it, or it isn't there any more: the next time the app opens, it stays that way. */
export function leaveHome(k: string | null): void {
  if (k && asApp()) try { localStorage.setItem(LEFT, mark(k)); } catch { /* it's asked for once more */ }
}
