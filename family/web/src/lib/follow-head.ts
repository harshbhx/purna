// The front camera for "Turn with your head". Loaded, with the face tracker (lib/find-face.ts), only once someone switches it on.
// It all happens on this device: each picture goes from the camera to the graphics chip and is gone. Nothing is shown,
// kept or sent, and stop() turns the camera off.
import faceNet from "facefilter/neuralNets/NN_4EXPR_3.json?url";
import { findFace, type Finder } from "./find-face";
import { insideApp } from "./inside-app";

/** Why there's no camera: somebody said no, or closed the question without an answer; there is none; another app has it; this browser
 *  belongs to an app that doesn't let it; or it just won't. */
export type Trouble = "denied" | "asked" | "missing" | "busy" | "inside" | "failed";
export class NoCamera extends Error {
  constructor(readonly why: Trouble) { super(why); }
}
export type Follower = Finder;

/** No new picture for this long (ms), and the camera has stopped, whatever it says. It never starts at all after that long. */
const STUCK_MS = 2500, NEVER_MS = 12_000;

const wait = (ms: number) => new Promise<void>((ok) => { setTimeout(ok, ms); });
/** Whether the browser would ask once more. If so, nobody has said no: the question was closed, or never came. */
const wouldAsk = async () => { try { return (await navigator.permissions.query({ name: "camera" as PermissionName })).state === "prompt"; } catch { return false; } };

async function openCamera(stopped: AbortSignal, again = true): Promise<MediaStream> {
  const m = navigator.mediaDevices as MediaDevices | undefined;
  if (!m?.getUserMedia) throw new NoCamera(insideApp() ? "inside" : "missing");
  try {
    return await m.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  } catch (err) {
    const what = (err as DOMException).name;
    if (what === "NotAllowedError" || what === "SecurityError") throw new NoCamera(insideApp() ? "inside" : (await wouldAsk()) ? "asked" : "denied");
    if (what === "NotFoundError" || what === "OverconstrainedError") throw new NoCamera("missing");
    if (what !== "NotReadableError" && what !== "AbortError") throw new NoCamera("failed");
    // Another app has it, or this page has only just let go of it, after the round before: a slow phone needs a moment for that.
    if (!again || stopped.aborted) throw new NoCamera("busy");
    await wait(900);
    return openCamera(stopped, false);
  }
}

/** Opens the camera and looks for a face. Fails with NoCamera. `onGone`: the camera, or the tracker's drawing, has stopped by itself.
 *  Opening it again may help. */
export async function followHead(stopped: AbortSignal, onGone: () => void): Promise<Follower> {
  const net = fetch(faceNet).then((r) => (r.ok ? r.json() : Promise.reject(new NoCamera("failed"))));
  net.catch(() => { /* said below, once the camera has answered */ });
  const stream = await openCamera(stopped), video = document.createElement("video");
  let finder: Finder | null = null, over = false, watch = 0, seen = -1, seenAt = 0;
  function stop() {
    if (over) return;
    over = true;
    clearInterval(watch);
    for (const t of stream.getTracks()) t.stop();
    finder?.stop();
    video.srcObject = null;
    video.remove();
  }
  const gone = () => { if (!over) { stop(); onGone(); } };
  stopped.addEventListener("abort", stop, { once: true });
  try {
    if (stopped.aborted) throw new DOMException("Switched off", "AbortError");
    stream.getVideoTracks()[0]?.addEventListener("ended", gone);
    // Two points in a corner, on top of everything and very nearly clear. Safari sends no pictures to a video that it counts as not to
    // be seen: hidden, wholly clear, or covered by something (WebKit bug 206843).
    video.setAttribute("aria-hidden", "true");
    video.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:2147483647";
    video.muted = video.playsInline = true;
    video.srcObject = stream;
    document.body.append(video);
    await Promise.race([video.play(), wait(NEVER_MS).then(() => { throw new NoCamera("failed"); })]);
    const NNC = await net;
    if (stopped.aborted) throw new DOMException("Switched off", "AbortError");
    finder = await findFace({ picture: video, size: () => [video.videoWidth || 4, video.videoHeight || 3], time: () => video.currentTime }, NNC, gone);
    if (over) finder.stop();
    watch = window.setInterval(() => {
      const now = performance.now();
      if (document.hidden || video.currentTime !== seen) { seen = video.currentTime; seenAt = now; return; }
      if (video.paused) void video.play().catch(() => { /* tried again in a moment */ });
      // iOS 17.4 mutes a camera for good when the page adds to its history, as Start does (WebKit bug 269846). Any phone stops one for a
      // call, or for another app. No picture is no picture: it's opened again.
      if (now - seenAt > STUCK_MS) gone();
    }, 500);
    return finder;
  } catch (err) {
    stop();
    throw err instanceof NoCamera || stopped.aborted ? err : new NoCamera("failed");
  }
}
