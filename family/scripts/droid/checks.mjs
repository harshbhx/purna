// Run in the page: words that are covered or cut off, buttons that can't be reached, and whether the page slides sideways.
export function covered() {
  const found = new Set(), words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const up = (el, is) => { for (; el && el !== document.documentElement; el = el.parentElement) if (is(el, getComputedStyle(el))) return el; return null; };
  for (let n = words.nextNode(); n; n = words.nextNode()) {
    const said = n.data.trim(), el = n.parentElement;
    if (said.length < 2 || !el || el.closest("[aria-hidden=true], [inert], option, script, style, noscript") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (up(el, (e, s) => s.clipPath !== "none" || (s.position === "absolute" && e.getBoundingClientRect().width <= 1))) continue;
    const whole = document.createRange(); whole.selectNodeContents(n);
    for (const b of whole.getClientRects()) {
      if (b.width < 6 || b.height < 6) continue;
      if ((b.right > innerWidth + 1 || b.left < -1) && !up(el, (_, s) => /auto|scroll|hidden|clip/.test(s.overflowX))) found.add(`off the screen: "${said.slice(0, 60)}"`);
      const box = up(el, (_, s) => /hidden|clip/.test(s.overflowX) || /hidden|clip/.test(s.overflowY)); if (box) { const c = box.getBoundingClientRect(); if (b.right > c.right + 2 || b.left < c.left - 2 || (b.bottom > c.bottom + 4 && c.height > 10 && c.bottom < innerHeight + 1)) found.add(`cut off by its box: "${said.slice(0, 60)}"`); }
      const y = b.top + b.height / 2; if (y < 0 || y > innerHeight) continue;
      for (const at of [0.15, 0.5, 0.85]) {
        const x = b.left + b.width * at, top = x > 0 && x < innerWidth ? document.elementFromPoint(x, y) : null;
        if (!top || top.contains(el) || el.contains(top) || el.closest("a, button, label, summary")?.contains(top)) continue;
        if (el instanceof SVGElement && top instanceof SVGElement && el.ownerSVGElement === top.ownerSVGElement && top.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) continue;
        const bar = up(top, (_, s) => /fixed|sticky/.test(s.position)); if (!bar || bar.contains(el)) found.add(`"${said.slice(0, 60)}" is under <${top.tagName.toLowerCase()}${top.id ? ` id=${top.id}` : ""}>`);
      }
    }
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) found.add(`the page slides sideways: ${document.documentElement.scrollWidth} in ${innerWidth}`);
  // What can be pressed, on a screen that doesn't scroll, has to be on it; and no two of them on top of each other.
  const still = document.querySelector("[data-stage]") && getComputedStyle(document.querySelector("[data-stage]")).overflowY === "hidden", all = [...document.querySelectorAll("button, a[href], input, summary, [role=button]")].filter((e) => !e.closest("[inert],[aria-hidden=true]") && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 4 && getComputedStyle(e).position !== "absolute" | e.tagName === "BUTTON");
  for (const e of all) {
    const b = e.getBoundingClientRect(), name = (e.innerText || e.getAttribute("aria-label") || e.id || e.tagName).trim().slice(0, 30);
    if (still && !up(e, (_, s) => /auto|scroll/.test(s.overflowY)) && (b.top < -2 || b.bottom > innerHeight + 2 || b.left < -2 || b.right > innerWidth + 2)) found.add(`button beyond the edge: "${name}" ${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}`);
    if (b.top > innerHeight || b.bottom < 0) continue;
    const x = b.left + b.width / 2, y = b.top + b.height / 2, top = x > 0 && x < innerWidth && y > 0 && y < innerHeight ? document.elementFromPoint(x, y) : e;
    if (top && !e.contains(top) && !top.contains(e) && !e.closest("label")?.contains(top) && !up(top, (_, s) => /fixed|sticky/.test(s.position))) found.add(`button "${name}" has <${top.tagName.toLowerCase()}${top.id ? ` id=${top.id}` : ""}> over its middle`);
  }
  return [...found];
}
export const size = () => ({ w: innerWidth, h: innerHeight, dots: devicePixelRatio, root: getComputedStyle(document.documentElement).fontSize, dark: matchMedia("(prefers-color-scheme: dark)").matches, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, bold: getComputedStyle(document.body).fontWeight, tiny: matchMedia("(max-width: 280px)").matches });
