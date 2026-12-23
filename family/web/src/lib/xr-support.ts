// What this browser can open in a headset, without loading three.js: /xr asks this first, then fetches the headset view.

/** A phone in the hand, not a headset: the same round over the camera's picture, but people tap instead of pinching. */
export function onPhone(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Android.*Mobile/.test(ua) && !/OculusBrowser|Quest|\b[VX]R\b/.test(ua);
}

/** Safari on a headset, which means Apple Vision Pro: it has WebXR nowhere else. It follows the eyes, and says where they
 *  were only at the moment of a pinch. */
export function followsEyes(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Version\/[\d.]+.* Safari\//.test(ua) && !/Chrome|Chromium|Android|CriOS/.test(ua);
}

/** Whether its pictures go to it as WebXR layers. Several browsers offer them and can't use them: Chrome on a PC takes one and
 *  never asks for the next picture, Chrome on an Android phone never shows it (three.js issue 35314). They work where the
 *  session says it has them, and in Meta's and Pico's browsers, whatever it says. The older way is for everybody else. */
export function takesLayers(features: readonly string[] | undefined, ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return !!features?.includes("layers") || /OculusBrowser|PicoBrowser/.test(ua);
}

/** The headset's own name, where its browser gives one: Chrome and Quest's do, Safari doesn't. */
export async function modelName(): Promise<string> {
  type Hints = { getHighEntropyValues?: (names: string[]) => Promise<Record<string, unknown>> };
  try {
    const h = await (navigator as { userAgentData?: Hints }).userAgentData?.getHighEntropyValues?.(["model", "platform", "platformVersion"]);
    return h ? [h.model, h.platform, h.platformVersion].filter((x) => typeof x === "string" && x).join(", ") : "";
  } catch { return ""; }
}

/** Passthrough (immersive-ar), a virtual room (immersive-vr), both, or neither. */
export async function xrSupport(): Promise<{ ar: boolean; vr: boolean }> {
  const xr = typeof navigator !== "undefined" ? navigator.xr : undefined;
  if (!xr) return { ar: false, vr: false };
  const ask = (m: XRSessionMode) => xr.isSessionSupported(m).catch(() => false);
  const [ar, vr] = await Promise.all([ask("immersive-ar"), ask("immersive-vr")]);
  return { ar, vr };
}
