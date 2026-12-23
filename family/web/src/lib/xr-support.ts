// What this browser can open in a headset, without loading three.js: /xr asks this first, then fetches the headset view.

/** A phone in the hand, not a headset: the same round over the camera's picture, but people tap instead of pinching. */
export function onPhone(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  return /Android.*Mobile/.test(ua) && !/OculusBrowser|Quest|\b[VX]R\b/.test(ua);
}

/** Passthrough (immersive-ar), a virtual room (immersive-vr), both, or neither. */
export async function xrSupport(): Promise<{ ar: boolean; vr: boolean }> {
  const xr = typeof navigator !== "undefined" ? navigator.xr : undefined;
  if (!xr) return { ar: false, vr: false };
  const ask = (m: XRSessionMode) => xr.isSessionSupported(m).catch(() => false);
  const [ar, vr] = await Promise.all([ask("immersive-ar"), ask("immersive-vr")]);
  return { ar, vr };
}
