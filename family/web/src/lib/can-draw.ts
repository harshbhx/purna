/** Whether this browser draws in three dimensions (WebGL2). Asked before anything is fetched for it. */
export function canDraw(): boolean {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}
