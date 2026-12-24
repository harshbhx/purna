// Nothing on a page lies over its words, and none of them run off the screen: on the commonest phone (sold as 360 x 800, with
// the browser's own bars it shows 360 x 680), and on a phone held sideways, which has hardly any height. What the page's own
// top and bottom bars cover while it scrolls doesn't count. The film on the home page has a test of its own (home.spec.ts).
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/play", "/for-families", "/for-therapists", "/devices", "/look", "/science", "/results", "/pilot", "/trust", "/partners", "/about", "/guides", "/docs", "/docs/safety", "/guides/eating-half-the-plate", "/family", "/family#example", "/family#example/rounds", "/family#example/therapist", "/doctor#demo", "/doctor#demo/papa"];

/** The words in view that something else covers, or that begin or end outside the screen. */
function covered(): string[] {
  const found = new Set<string>(), words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const up = (el: Element | null, is: (e: Element, s: CSSStyleDeclaration) => boolean): Element | null => { for (; el && el !== document.documentElement; el = el.parentElement) if (is(el, getComputedStyle(el))) return el; return null; };
  for (let n = words.nextNode() as Text | null; n; n = words.nextNode() as Text | null) {
    const said = n.data.trim(), el = n.parentElement!;
    if (said.length < 2 || el.closest("[aria-hidden=true], [inert], option, script, style, noscript") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (up(el, (e, s) => s.clipPath !== "none" || (s.position === "absolute" && e.getBoundingClientRect().width <= 1))) continue;      // for screen readers only
    const whole = document.createRange();
    whole.selectNodeContents(n);
    for (const b of whole.getClientRects()) {
      if (b.width < 6 || b.height < 6) continue;
      if ((b.right > innerWidth + 1 || b.left < -1) && !up(el, (_, s) => /auto|scroll|hidden|clip/.test(s.overflowX))) found.add(`off the screen: "${said.slice(0, 60)}"`);
      const y = b.top + b.height / 2;
      if (y < 0 || y > innerHeight) continue;
      for (const at of [0.15, 0.5, 0.85]) {
        const x = b.left + b.width * at, top = x > 0 && x < innerWidth ? document.elementFromPoint(x, y) : null;
        if (!top || top.contains(el) || el.contains(top) || el.closest("a, button, label, summary")?.contains(top)) continue;
        // In a drawing what comes first lies underneath: a number's own disc doesn't cover it, though Safari's engine finds the disc there.
        if (el instanceof SVGElement && top instanceof SVGElement && el.ownerSVGElement === top.ownerSVGElement && top.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) continue;
        const bar = up(top, (_, s) => /fixed|sticky/.test(s.position));
        if (!bar || bar.contains(el)) found.add(`"${said.slice(0, 60)}" is under <${top.tagName.toLowerCase()}${top.id ? ` id=${top.id}` : ""}>`);
      }
    }
  }
  return [...found];
}

for (const [how, width, height] of [["upright", 360, 680], ["held sideways", 740, 330]] as const) test(`no word is covered or cut off on a phone ${how}`, async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen has room");
  test.setTimeout(180_000);
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PAGES) {
    await page.goto("about:blank");
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const all = await page.evaluate(() => document.documentElement.scrollHeight), bad = new Set<string>();
    for (let y = 0; y < Math.min(all, 14_000); y += Math.round(height * 0.7)) {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      for (const x of await page.evaluate(covered)) bad.add(x);
    }
    // The family's page has another small thing for every day of the week, each with a picture of its own.
    const another = page.locator("#tip").getByRole("button");
    if (await another.count()) for (let day = 0; day < 6; day++) { await another.click(); await page.locator("#tip").evaluate((e) => e.scrollIntoView({ block: "center" })); for (const x of await page.evaluate(covered)) bad.add(x); }
    expect([...bad], path).toEqual([]);
  }
});
