// What this browser can open in a headset, without loading three.js: /xr asks this first, then fetches the headset view.

/** Passthrough (immersive-ar), a virtual room (immersive-vr), both, or neither. */
export async function xrSupport(): Promise<{ ar: boolean; vr: boolean }> {
  const xr = typeof navigator !== "undefined" ? navigator.xr : undefined;
  if (!xr) return { ar: false, vr: false };
  const ask = (m: XRSessionMode) => xr.isSessionSupported(m).catch(() => false);
  const [ar, vr] = await Promise.all([ask("immersive-ar"), ask("immersive-vr")]);
  return { ar, vr };
}
