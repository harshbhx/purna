// The front camera and the face tracker for "Turn with your head". Loaded only once someone switches it on.
// It all happens on this device: each picture goes from the camera to the graphics chip and is gone. Nothing is shown,
// kept or sent, and stop() turns the camera off. The tracker is Jeeliz FaceFilter (family/THIRD_PARTY.md).
import tracker from "facefilter/dist/jeelizFaceFilter.moduleES6.js";
import faceNet from "facefilter/neuralNets/NN_LIGHT_1.json?url";
import type { Face } from "./look";

export type Trouble = "denied" | "missing" | "failed";
export class NoCamera extends Error {
  constructor(readonly why: Trouble) { super(why); }
}

export interface Follower {
  /** What the newest picture showed, once for each picture. */
  read: () => Face | null;
  stop: () => void;
}

async function openCamera(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  } catch (err) {
    const why = (err as DOMException).name;
    throw new NoCamera(why === "NotAllowedError" || why === "SecurityError" ? "denied" : why === "NotFoundError" || why === "OverconstrainedError" ? "missing" : "failed");
  }
}

const DEG = 180 / Math.PI;

/** Opens the camera and looks for a face. Fails with NoCamera. `onGone`: the camera was unplugged or taken away. */
export async function followHead(stopped: AbortSignal, onGone: () => void): Promise<Follower> {
  const net = fetch(faceNet).then((r) => (r.ok ? r.json() : Promise.reject(new NoCamera("failed"))));
  net.catch(() => { /* said below, once the camera has answered */ });
  const stream = await openCamera();
  const holder = document.createElement("div"), video = document.createElement("video"), canvas = document.createElement("canvas"), face = tracker.create_new();
  let ready = false, over = false;
  function stop() {
    if (over) return;
    over = true;
    for (const t of stream.getTracks()) t.stop();
    video.srcObject = null;
    holder.remove();
    // Browsers only have room for a few drawings at a time, so this one is given back at once.
    const release = () => (canvas.getContext("webgl2") ?? canvas.getContext("webgl"))?.getExtension("WEBGL_lose_context")?.loseContext();
    if (ready) void face.destroy().then(release, release);
  }
  stopped.addEventListener("abort", stop, { once: true });
  try {
    stream.getVideoTracks()[0]?.addEventListener("ended", () => { if (!over) onGone(); });
    // Out of sight rather than hidden: some browsers stop a hidden video.
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    video.muted = video.playsInline = true;
    video.srcObject = stream;
    holder.append(video, canvas);
    document.body.append(holder);
    await video.play();
    canvas.width = 320;
    canvas.height = Math.round((320 * (video.videoHeight || 3)) / (video.videoWidth || 4));
    const NNC = await net;
    if (stopped.aborted) throw new DOMException("Switched off", "AbortError");
    let latest: Face | null = null;
    await new Promise<void>((ok, no) => {
      face.init({
        canvas, NNC, maxFacesDetected: 1, animateDelay: 8, videoSettings: { videoElement: video },
        // Its own smoothing is for masks on a face, which may lag. HeadTurn does ours.
        stabilizationSettings: { alphaRange: [0.35, 1] },
        callbackReady: (err) => { if (err) { no(new NoCamera("failed")); return; } ready = true; if (over) void face.destroy(); ok(); },
        // The picture isn't mirrored: a turn or a move to their own left goes to its right.
        callbackTrack: (s) => { latest = { sure: s.detected, yaw: s.ry * DEG, left: s.x, up: s.y }; },
      });
    });
    return { read: () => { const f = latest; latest = null; return f; }, stop };
  } catch (err) {
    stop();
    throw err instanceof NoCamera || stopped.aborted ? err : new NoCamera("failed");
  }
}
