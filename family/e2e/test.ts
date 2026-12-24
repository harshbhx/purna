// Playwright's own `test`, for browsers whose driver loses count. In Firefox and in Safari's engine it now and then misses that a
// page has loaded: the page is there, every file was answered, and goto() goes on waiting until the test's time is up. (22 of 49
// unreliable results in 28 runs of CI in December 2026, never in Chrome; the traces show it.) So after a quarter of a minute the
// page itself is asked, and if it says that it's a new one and complete, the test goes on. A page that really doesn't finish loading fails as before.
import { errors, test as base, type Page } from "@playwright/test";
export { expect, type APIRequestContext, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";

const ENOUGH = 15_000;

function patient(page: Page) {
  const goto = page.goto.bind(page), reload = page.reload.bind(page), soon = <T>(p: Promise<T>) => Promise.race([p.catch(() => null), new Promise<null>((ok) => setTimeout(ok, 3000, null))]);
  /** The page that's about to be left is marked, so that it can't be taken for the next one. */
  const mark = () => soon(page.evaluate(() => { (window as unknown as { left: boolean }).left = true; }));
  const there = () => soon(page.evaluate(() => document.readyState === "complete" && location.href !== "about:blank" && !(window as unknown as { left?: boolean }).left));
  async function wait<T>(first: () => Promise<T>, again: () => Promise<T>, where: string): Promise<T | null> {
    await mark();
    try { return await first(); } catch (e) {
      if (!(e instanceof errors.TimeoutError)) throw e;
      const ok = await there();
      console.log(`${where}: the driver missed that it loaded; ${ok ? "it's there" : "asked for once more"}`);
      return ok ? null : again();
    }
  }
  page.goto = (url, o) => (o?.timeout ? goto(url, o) : wait(() => goto(url, { ...o, timeout: ENOUGH }), () => goto(url, o), url));
  page.reload = (o) => (o?.timeout ? reload(o) : wait(() => reload({ ...o, timeout: ENOUGH }), () => reload(o), "reload"));
}

export const test = base.extend<object, { patience: void }>({
  patience: [async ({ browser }, use) => {
    if (browser.browserType().name() !== "chromium") {
      const make = browser.newContext.bind(browser);
      browser.newContext = async (o) => { const c = await make(o); c.on("page", patient); return c; };
    }
    await use();
  }, { scope: "worker", auto: true }],
});
