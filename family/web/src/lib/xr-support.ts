// What this browser can open in a headset, without loading three.js: /xr asks this first, then fetches the headset view.

/** A headset's own browser, by what it calls itself: only for what has to be known before anything can be asked. "OculusBrowser" is
 *  the token Meta documents (developers.meta.com/vr/documentation/web/browser-specs). Snap's and Magic Leap's are guesses. */
const WORN = /OculusBrowser|PicoBrowser|Quest|Spectacles|SPECS|Magic Leap|\b[VX]R\b/;
/** Whether this is a headset's browser already, by its name: for somebody who's told to open the page in one. Vision Pro's calls
 *  itself a Mac's, and has WebXR where a Mac's has none. */
export const inHeadset = (ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean => WORN.test(ua) || (followsEyes(ua) && typeof navigator !== "undefined" && !!navigator.xr);
/** A phone in the hand, not a headset: the same round over the camera's picture, but people tap instead of pinching. It's a
 *  guess, for the page's words. Once the camera or the headset is open, the session says which it is (heldInHand). */
export function onPhone(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Android.*Mobile/.test(ua) && !WORN.test(ua);
}
/** Any phone, also one that has nothing of this: no iPhone's browser has WebXR. */
export const inPocket = (ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean => onPhone(ua) || /iPhone|iPod/.test(ua);
/** An Android phone's browser that has no WebXR at all, where the same phone's Chrome may well open the camera: Firefox, and the one inside
 *  another app (WhatsApp, Instagram). Android writes "wv" into the name of each of those. */
export const tryChrome = (ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean => onPhone(ua) && (/; wv\)/.test(ua) || !(navigator as { xr?: unknown }).xr);
/** A phone or a tablet, for all we know: worth asking whether the page may lie over its camera's picture. A headset can say yes
 *  to that as well (Meta's may), and hang the page in the room, in front of the table. */
export const mayBeHeld = (ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean => /Android/.test(ua) && !WORN.test(ua);
/** The page lies over the camera's picture, on a screen in somebody's hand. Chrome calls every overlay a "screen", a headset's
 *  too, so what the session says about itself counts as well. */
export const heldInHand = (s: Pick<XRSession, "domOverlayState" | "interactionMode">): boolean => s.domOverlayState?.type === "screen" && s.interactionMode !== "world-space";

/** Safari on a headset, which means Apple Vision Pro: it has WebXR nowhere else. It follows the eyes, and says where they
 *  were only at the moment of a pinch. */
export function followsEyes(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Version\/[\d.]+.* Safari\//.test(ua) && !/Chrome|Chromium|Android|CriOS/.test(ua);
}

/** Whether its pictures go to it as WebXR layers: only in Meta's browser and Pico's, where they've been seen to work. Others offer
 *  them, or even say that they have them, and then nobody sees a thing: Chrome on a PC never asks for the next picture (A-Frame
 *  issue 5864), Chrome 157 on Linux shows black (utzcoz/chromium-webxr-linux issue 10), Chrome on an Android phone never shows what
 *  was drawn, and in Safari three.js drew nothing (bugs.webkit.org 314556). The older way is one that every browser has to have. */
export const takesLayers = (ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean => /OculusBrowser|PicoBrowser/.test(ua);

type Hints = { getHighEntropyValues?: (names: string[]) => Promise<Record<string, unknown>> };
const hints = async (): Promise<Record<string, unknown>> => { try { return (await (navigator as { userAgentData?: Hints }).userAgentData?.getHighEntropyValues?.(["model", "platform", "platformVersion", "formFactors"])) ?? {}; } catch { return {}; } };
/** The headset's own name and kind, where its browser gives them: Chrome and Quest's do, Safari doesn't. */
export async function modelName(): Promise<string> {
  const h = await hints();
  return [h.model, h.platform, h.platformVersion, ...(Array.isArray(h.formFactors) ? h.formFactors : [])].filter((x) => typeof x === "string" && x).join(", ").slice(0, 120);
}
/** What kind of thing it says it runs on ("Mobile", "Tablet", "Desktop", "XR"), where it does. */
export const forms = async (): Promise<string[]> => { const f = (await hints()).formFactors; return Array.isArray(f) ? f.filter((x): x is string => typeof x === "string") : []; };
/** Whether the browser says it's worn on a head. Android's headsets run Chrome, and by its name that's a phone's or a computer's. */
export const saysWorn = async (): Promise<boolean> => (await forms()).includes("XR");

/** Passthrough (immersive-ar), a virtual room (immersive-vr), both, or neither. Safari on Vision Pro has said yes to passthrough
 *  without having it (bugs.webkit.org 305459), so there it counts as no until somebody has seen it work. */
export async function xrSupport(): Promise<{ ar: boolean; vr: boolean }> {
  const xr = typeof navigator !== "undefined" ? navigator.xr : undefined;
  if (!xr) return { ar: false, vr: false };
  const ask = async (m: XRSessionMode) => !(m === "immersive-ar" && followsEyes()) && xr.isSessionSupported(m).catch(() => false);
  const [ar, vr] = await Promise.all([ask("immersive-ar"), ask("immersive-vr")]);
  return { ar, vr };
}
