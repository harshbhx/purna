// Written into the page before anything of its own runs: notes what the page asks the browser for in AR, what it's told, and
// what the frames then have in them. It changes nothing.
(() => {
  const xr = navigator.xr, seen = (window.__seen = { asked: [], frames: 0, poses: 0, hits: 0, firstPose: null, firstHit: null, events: [], ended: null });
  if (!xr) return;
  const now = () => Math.round(performance.now()), ask = xr.requestSession.bind(xr);
  xr.requestSession = async (mode, init) => {
    const it = { mode, optional: init?.optionalFeatures ?? null, at: now() };
    seen.asked.push(it);
    try {
      const s = await ask(mode, init);
      Object.assign(it, { said: "opened", after: now() - it.at, features: [...(s.enabledFeatures ?? [])], overlay: s.domOverlayState?.type ?? null, interaction: s.interactionMode ?? null, blend: s.environmentBlendMode ?? null, rate: s.frameRate ?? null });
      seen.opened = now();
      s.addEventListener("end", () => { seen.ended = now() - seen.opened; });
      s.addEventListener("visibilitychange", () => seen.events.push([now() - seen.opened, `visible: ${s.visibilityState}`]));
      for (const t of ["selectstart", "select", "selectend"]) s.addEventListener(t, (e) => { const p = e.frame?.getPose(e.inputSource.targetRaySpace, seen.space ?? e.inputSource.targetRaySpace); seen.events.push([now() - seen.opened, `${t} ${e.inputSource.targetRayMode} ${p ? "with a place" : "without a place"}`]); });
      s.addEventListener("inputsourceschange", (e) => seen.events.push([now() - seen.opened, `sources +${e.added.length} -${e.removed.length}`]));
      return s;
    } catch (e) { Object.assign(it, { said: e.name, why: e.message, after: now() - it.at }); throw e; }
  };
  const f = globalThis.XRFrame?.prototype;
  if (!f) return;
  const pose = f.getViewerPose, hit = f.getHitTestResults;
  f.getViewerPose = function (space) { const p = pose.call(this, space); seen.frames++; seen.space = space; if (p) { seen.poses++; seen.firstPose ??= now() - seen.opened; const { x, y, z } = p.transform.position; seen.at = [x, y, z].map((v) => +v.toFixed(3)); seen.emulated = p.emulatedPosition; } return p; };
  if (hit) f.getHitTestResults = function (src) { const r = hit.call(this, src); if (r.length) { seen.hits++; seen.firstHit ??= now() - seen.opened; } return r; };
})();
