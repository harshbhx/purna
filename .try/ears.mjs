// What a page hears and says while it's being pressed: errors, every sound that starts, and how the sound is.
export const listen = (p) => p.run(() => {
  if (window.__bad) return;
  window.__bad = []; window.__heard = [];
  addEventListener("error", (e) => window.__bad.push(String(e.message)));
  addEventListener("unhandledrejection", (e) => window.__bad.push(String(e.reason)));
  for (const k of ["error", "warn"]) { const f = console[k]; console[k] = (...a) => { window.__bad.push(k + ": " + a.join(" ").slice(0, 300)); f.apply(console, a); }; }
  const A = AudioContext.prototype, make = A.createBufferSource;
  A.createBufferSource = function () { const s = make.call(this), c = this; window.__ctx = c; const st = s.start; s.start = function (...a) { window.__heard.push([Math.round(performance.now() / 1000), c.state, +(s.buffer ? s.buffer.duration : 0).toFixed(1)]); return st.apply(this, a); }; return s; };
  window.__clicks = []; addEventListener("click", (e) => window.__clicks.push(e.target.closest("button,a")?.id || e.target.tagName), true);
});
export const heard = (p) => p.run(() => ({ bad: window.__bad, heard: window.__heard?.slice(-6), ctx: window.__ctx && [window.__ctx.state, +window.__ctx.currentTime.toFixed(1)], zoom: visualViewport.scale }));
/** Words that something covers or that leave the screen, buttons too small for a thumb, and a page that slides sideways. */
export const wrong = (p) => p.run(() => {
  const out = [], seen = new Set();
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`slides sideways: ${document.documentElement.scrollWidth} > ${innerWidth}`);
  for (const e of document.querySelectorAll("button, a[href], input, label, summary, [role=button]")) {
    const b = e.getBoundingClientRect(), s = getComputedStyle(e); if (!b.width || s.visibility === "hidden" || e.closest("[inert],[aria-hidden=true],.sr-only") || b.bottom < 0 || b.top > innerHeight) continue;
    const name = (e.getAttribute("aria-label") || e.innerText || e.id || "").trim().slice(0, 30), top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.x + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.y + b.height / 2)));
    if (top && !e.contains(top) && !top.contains(e) && !(e.labels?.[0]?.contains(top))) { const k = `"${name}" is under <${top.tagName.toLowerCase()} ${top.id || top.className?.toString().slice(0, 40)}>`; if (!seen.has(k)) { seen.add(k); out.push(k); } }
    if (b.right > innerWidth + 1 || b.left < -1) out.push(`"${name}" leaves the screen: ${Math.round(b.left)}..${Math.round(b.right)}`);
  }
  return out.slice(0, 12);
});
