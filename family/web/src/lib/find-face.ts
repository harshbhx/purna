// Finds one face in pictures from a camera, and says which way it's turned. The tracker is Jeeliz FaceFilter (family/THIRD_PARTY.md).
// It's made for masks on faces in good light, close by; here it's set up for a turn of the head, in rooms as they are. Two things are
// done to each picture first: its light is evened out (lib/even-light.ts), and while there's no face yet, some of the
// pictures are closer ones, because the tracker overlooks a small face, and finds a larger one sooner.
import tracker from "facefilter/dist/jeelizFaceFilter.moduleES6.js";
import { EvenLight } from "./even-light";
import type { Face } from "./look";

/** Where the pictures come from. `time` changes when there's a new one. */
export interface Film { picture: CanvasImageSource; size: () => readonly [number, number]; time: () => number }
export interface Finder {
  /** What the newest picture showed, once for each look. */
  read: () => Face | null;
  /** How bright it is where their face is, or where one would be: 0 to 1. Asked for now and then: it stops the graphics chip for a moment. */
  light: () => number;
  /** How long the tracker rests between two looks (ms). */
  rest: (ms: number) => void;
  stop: () => void;
}

/** `threshold`: 1.2 by itself. The rest is what it takes to be sure in the dark, and never more looks than these: by itself it takes as
 *  many as the chip can do, and the table is drawn on the same one. */
const SCAN = { threshold: 0.7, nDetectsPerLoop: 3 };
/** The longer side of what the tracker sees (points), how near it goes in turn, and for how many looks at a time. */
const SIZE = 320, NEAR = [1.6, 1, 2.2], EACH = 6;
/** As sure as this, and there may be a face. For this many looks after it's gone, the picture stays as near as it was. */
const MAYBE = 0.3, STAYS = 6;
const DEG = 180 / Math.PI;

/** `net`: the face model, read. `onGone`: the drawing that the tracker lives in was taken away, as a phone does when it's short of room. */
export async function findFace(film: Film, net: unknown, onGone: () => void): Promise<Finder> {
  const face = tracker.create_new(), canvas = document.createElement("canvas");
  const shape = () => { const [w, h] = film.size(), k = SIZE / Math.max(w, h, 1); return [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))] as const; };
  let [w, h] = shape(), latest: Face | null = null, at: Face | null = null, sure = 0, ready = false, over = false;
  let taken = NaN, stamp = 0, zoom = NEAR[0], looks = 0, gone = STAYS;
  canvas.width = w;
  canvas.height = h;
  const even = new EvenLight(w, h);
  // The tracker asks what time it is in its film just before it takes a picture. That's when the newest one is drawn for it.
  Object.defineProperty(even.canvas, "currentTime", { get: () => {
    const now = film.time(), near = gone < STAYS ? zoom : NEAR[Math.floor(looks / EACH) % NEAR.length];
    if (now === taken && near === zoom) return stamp;
    const [w1, h1] = shape();
    // A phone was turned round, or its camera only now says which way up it is.
    if (w1 !== w || h1 !== h) { w = w1; h = h1; canvas.width = w; canvas.height = h; even.size(w, h); setTimeout(() => { if (!over) face.resize(); }); }
    taken = now;
    zoom = near;
    even.draw(film.picture, ...film.size(), zoom);
    return (stamp += 0.1);
  } });
  function stop() {
    if (over) return;
    over = true;
    // Browsers only have room for a few drawings at a time, so this one is given back at once.
    const release = () => (canvas.getContext("webgl2") ?? canvas.getContext("webgl"))?.getExtension("WEBGL_lose_context")?.loseContext();
    if (ready) void face.destroy().then(release, release);
  }
  await new Promise<void>((ok, no) => {
    face.init({
      canvas, NNC: net, antialias: false, maxFacesDetected: 1, animateDelay: 8, videoSettings: { videoElement: even.canvas }, scanSettings: SCAN,
      // Its own smoothing is for masks on a face, which may lag. HeadTurn does ours.
      stabilizationSettings: { alphaRange: [0.7, 1] },
      callbackReady: (err) => {
        if (err && ready) { if (!over) { stop(); onGone(); } return; }
        if (err) { no(new Error(err)); return; }
        ready = true;
        if (over) void face.destroy();
        ok();
      },
      callbackTrack: (s) => {
        // How sure it is comes smoothed, a fifth of the way at a time. That's undone here, because the moment it loses a face it calls
        // it straight ahead, while the smoothed number still says that it has one.
        const now = Math.max(0, Math.min(1, (s.detected - 0.8 * sure) / 0.2));
        sure = s.detected;
        looks++;
        gone = now > MAYBE ? 0 : gone + 1;
        // The picture isn't mirrored: a turn or a move to their own left goes to its right.
        latest = { sure: now, yaw: s.ry * DEG, left: s.x / zoom, up: s.y / zoom, size: s.s / zoom };
        if (now > 0.6) at = latest;
      },
    });
  });
  return {
    read: () => { const f = latest; latest = null; return f; },
    light: () => even.around(at?.left, at?.up),
    rest: (ms) => { if (!over) face.set_animateDelay(ms); },
    stop,
  };
}
