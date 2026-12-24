// Whether this browser is one inside another app, as a link from Instagram, Facebook or WhatsApp opens. Most of them can't use
// the camera, and the way out is to open the same page in the phone's own browser.
export function insideApp(ua: string = typeof navigator !== "undefined" ? navigator.userAgent : ""): boolean {
  if (/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|\bLine\/|Snapchat|BytedanceWebview|musical_ly|TikTok|MicroMessenger|\bGSA\//.test(ua)) return true;
  // Android says so itself; on an iPhone, only a browser proper calls itself Safari.
  return /; wv\)/.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));
}
