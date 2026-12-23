// Where "Start" goes: the headset version inside Meta's headset browser, the table on screen everywhere else. This only
// picks the better door; /xr itself asks the browser what it can really do (lib/xr-support.ts), and /play links to it.
// "OculusBrowser" is the token Meta documents: https://developers.meta.com/vr/documentation/web/browser-specs/
export function inHeadset(ua: string = typeof navigator === "undefined" ? "" : navigator.userAgent): boolean {
  return /OculusBrowser/.test(ua);
}
export const startHref = (ua?: string): string => (inHeadset(ua) ? "/xr" : "/play");
/** The same two doors for a check (Core/Check.ts), and whether the address asked for one. */
export const checkHref = (ua?: string): string => `${startHref(ua)}?check`;
export const asksForCheck = (): boolean => typeof location !== "undefined" && new URLSearchParams(location.search).has("check");
