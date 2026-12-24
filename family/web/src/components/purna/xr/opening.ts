// Opening a headset, whichever it is. Every extra is asked for and none is needed, and where a browser won't open with them
// it's asked again for less, so one that nobody has tried yet still gets as far as it can.
import { SRGBColorSpace, WebGLRenderer } from "three";
import { followsEyes, mayBeHeld, takesLayers } from "@/lib/xr-support";
import { listen, type Input } from "./pointing";

/** It opened only when asked for less: without the extras, or without layers. */
export type Second = "" | "plain" | "layers";

/** The features worth asking for. None is required: everything works without each of them. Vision Pro isn't asked to follow the
 *  hands: it asks the person a second time for that and then hides their own hands, for the page to draw, though every press there
 *  comes from the eyes and a pinch anyway. */
function sessionInit(overlay: HTMLElement | null | undefined): XRSessionInit {
  const optionalFeatures = ["hit-test", ...(followsEyes() ? [] : ["hand-tracking"]), ...(takesLayers() ? ["layers"] : [])];
  if (!overlay || !mayBeHeld()) return { optionalFeatures };
  return { optionalFeatures: [...optionalFeatures, "dom-overlay"], domOverlay: { root: overlay } };
}
/** A "no" from the person, and a headset that's busy with something else: asking for less won't change either. */
const FINAL = new Set(["NotAllowedError", "SecurityError", "InvalidStateError", "AbortError"]);

/** Call it straight from a click: browsers only open headset sessions from a user gesture. */
export async function openSession(xr: XRSystem, mode: XRSessionMode, overlay?: HTMLElement | null): Promise<{ session: XRSession; second: Second }> {
  try { return { session: await xr.requestSession(mode, sessionInit(overlay)), second: "" }; }
  catch (err) {
    if (FINAL.has((err as DOMException)?.name)) throw err;
    // Somebody who took their time over the browser's question has pressed too long ago for a second request. Then it's the answer to
    // the first that counts, and not that nobody pressed anything.
    try { return { session: await xr.requestSession(mode), second: "plain" }; }
    catch (again) { throw (again as DOMException)?.name === "SecurityError" ? err : again; }
  }
}

/** three.js draws into layers wherever the browser has the word for them (WebXRManager.setSession). Without the word, for as
 *  long as this takes, it draws the older way. */
async function without(layers: boolean, join: () => Promise<void>): Promise<void> {
  const binding = (globalThis as { XRWebGLBinding?: { prototype: object } }).XRWebGLBinding?.prototype, word = "createProjectionLayer", had = binding && Object.getOwnPropertyDescriptor(binding, word);
  if (layers || !had) return join();
  Reflect.deleteProperty(binding, word);
  try { await join(); } finally { Object.defineProperty(binding, word, had); }
}

/** Joins a renderer to the session. three.js starts to listen to the session before it knows whether it can draw for it, and
 *  doesn't stop when it can't: every press after that would reach a renderer that's gone. So what it listens to is noted
 *  while it tries, and taken back if it fails. */
async function join(renderer: WebGLRenderer, session: XRSession, layers: boolean): Promise<void> {
  const heard: [string, EventListenerOrEventListenerObject][] = [], add = session.addEventListener, own = Object.prototype.hasOwnProperty.call(session, "addEventListener");
  session.addEventListener = ((type: string, fn: EventListenerOrEventListenerObject, how?: AddEventListenerOptions) => { heard.push([type, fn]); add.call(session, type, fn, how); }) as typeof add;
  try { await without(layers, () => renderer.xr.setSession(session)); }
  catch (err) { for (const [type, fn] of heard) session.removeEventListener(type, fn); throw err; }
  finally { if (own) session.addEventListener = add; else delete (session as { addEventListener?: unknown }).addEventListener; }
}

export interface Screen3D {
  renderer: WebGLRenderer; inputs: Input[]; second: Second; close: () => void;
  /** Draws the older way from now on, for a browser that took a layer and shows nothing. Null where it's drawn that way already. */
  older: (() => Promise<void>) | null;
  /** Joins the session anew, after the browser took the graphics away and gave them back: what it drew into is gone. */
  again: () => Promise<void>;
}

/** Gives the session a picture to show. `own`: their own room, where there's little else to draw, so words can be sharper. */
export async function present(session: XRSession, own: boolean): Promise<Screen3D> {
  const make = async (layers: boolean): Promise<Omit<Screen3D, "second">> => {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.info.autoReset = false;
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType("local");
    renderer.xr.setFramebufferScaleFactor(own ? 1.2 : 1);
    // The canvas lives in a hidden holder: a headset draws it itself, and the page never shows it.
    const holder = document.createElement("div");
    holder.hidden = true;
    renderer.domElement.setAttribute("aria-hidden", "true");
    holder.appendChild(renderer.domElement);
    document.body.appendChild(holder);
    const close = () => { renderer.dispose(); renderer.forceContextLoss(); holder.remove(); };   // a headset's memory is small: give it back now, not whenever
    const inputs = listen(renderer);
    let into = layers;
    try { await join(renderer, session, layers); } catch (err) { close(); throw err; }
    return { renderer, inputs, close, older: layers ? () => join(renderer, session, (into = false)) : null, again: () => join(renderer, session, into) };
  };
  const layers = takesLayers();
  try { return { ...(await make(layers)), second: "" }; }
  catch (err) {
    // A browser can say it has layers and then not make one. The older way to show a picture works everywhere.
    if (!layers) throw err;
    return { ...(await make(false)), second: "layers" };
  }
}
