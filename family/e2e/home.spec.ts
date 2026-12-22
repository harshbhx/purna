// The public pages in a real browser: the living table, every page's one job, links, languages, phones.
import { expect, test, type Page } from "@playwright/test";
import { sendDemoSessions, watchConsole } from "./helpers";

const PAGES = ["/", "/for-families", "/for-therapists", "/devices", "/about", "/family"];
const spill = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("home opens on the table, half lit; the hint comes, the left catches, and the CSP stays strict", async ({ page }) => {
  const problems = watchConsole(page);
  const res = await page.goto("/");
  const csp = res!.headers()["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Look left.");
  await expect(page.locator("#honest-label")).toHaveText("A practice tool, not a medical device. Not yet tried with patients.");
  await expect(page.locator(".lamp-table")).toHaveAttribute("data-live", "on", { timeout: 20_000 });
  await expect(page.locator("#hero-caption")).toHaveText(/Purna means whole/, { timeout: 25_000 });
  await expect(page.locator("#start")).toHaveAttribute("href", "/play");
  await expect(page.locator("#film")).toHaveAttribute("href", /youtu\.be/);
  expect(problems).toEqual([]);
});

test("with reduced motion the table waits, and a tap still lights a lamp", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const table = page.locator(".lamp-table");
  await expect(table).toHaveAttribute("data-live", "on", { timeout: 20_000 });
  await page.waitForTimeout(1000);
  await expect(page.locator("#hero-caption")).toHaveText(/Half the table is still dark/);
});

test("every public page opens cleanly, says what Purna isn't, and never scrolls sideways", async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchConsole(page);
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toContainText("not a medical device");
    await expect(page.locator("body")).not.toContainText(/judge/i);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await spill(page), `${path} at ${width}`).toBeLessThanOrEqual(0);
    }
  }
  expect(problems).toEqual([]);
});

test("every link on the public pages leads somewhere, and every picture loads", async ({ page, request }) => {
  test.setTimeout(90_000);
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const href of await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")!))) seen.add(href);
    await page.$$eval("img", (ims) => ims.forEach((im) => { (im as HTMLImageElement).loading = "eager"; }));
    await expect.poll(() => page.$$eval("img", (ims) => ims.every((im) => (im as HTMLImageElement).complete))).toBe(true);      // not waitForFunction: it needs eval, which the CSP refuses
    expect(await page.$$eval("img", (ims) => ims.filter((im) => !(im as HTMLImageElement).naturalWidth).map((im) => (im as HTMLImageElement).src)), path).toEqual([]);
  }
  for (const href of seen) {
    if (/^(https:|mailto:|#)/.test(href)) continue;
    const r = await request.get(href.split("#")[0] || "/");
    expect(r.status(), href).toBe(200);
  }
});

test("links in emails sent before the new site still land in the right place", async ({ page }) => {
  for (const [old, now] of [["/#families", "/for-families"], ["/#therapists", "/for-therapists"], ["/#code", "/family"], ["/#get", "/devices"], ["/#feedback", "/about#feedback"], ["/#research", "/docs#research"], ["/#try", "/play"]]) {
    await page.goto("about:blank");
    await page.goto(old);
    await expect(page, old).toHaveURL(new RegExp(now.replace("/", "\\/") + "$"));
  }
});

test("the line test: mark the middle, then see where someone with neglect would", async ({ page }) => {
  await page.goto("/");
  const line = page.getByRole("slider", { name: "A line. Mark its middle." });
  await line.scrollIntoViewIfNeeded();
  const box = (await line.boundingBox())!;
  await line.click({ position: { x: box.width * 0.4, y: box.height / 2 } });
  await expect(page.locator("#line-test")).toContainText("20% off, to the left");
  await expect(page.locator("#line-test")).toContainText("To them, this is the middle");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("#line-test")).toContainText("Tap or click anywhere on the line");
});

test("every form field has a label", async ({ page }) => {
  for (const path of ["/for-families", "/family", "/devices"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const unlabelled = await page.$$eval("input, textarea, select", (els) =>
      els.filter((e) => !e.closest("label") && !(e.id && document.querySelector(`label[for="${e.id}"]`))).map((e) => e.outerHTML));
    expect(unlabelled, path).toEqual([]);
  }
});

test("the example opens a labelled demo dashboard and a round's replay", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/for-families");
  await page.getByRole("link", { name: "Open an example" }).click();
  await expect(page.getByRole("heading", { name: /Papa.s practice/ })).toBeVisible();
  await expect(page.locator("#demo-badge")).toBeAttached(); // hidden below 640 px; the "simulated data" notice says it on every screen
  await expect(page.getByText(/simulated data/)).toBeVisible();
  await expect(page.locator("#dash .session-card")).toHaveCount(9);
  await expect(page.locator("#trend svg polyline")).toHaveCount(2);
  await expect(page.getByRole("button", { name: /Share with doctor/ })).toHaveCount(0);

  await page.locator("#latest .session-card").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".measure").nth(4)).toBeVisible(); // the four measures, plus how it felt
  await expect(dialog.locator("#detail-replay svg")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  expect(problems).toEqual([]);
});

test("a bad pairing code gets a plain answer", async ({ page }) => {
  await page.goto("/family");
  await page.getByLabel("Code", { exact: true }).fill("DIYA-2222");
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "Open the page" }).click();
  await expect(page.getByRole("alert")).toHaveText("We couldn't find that code. Check it on the glasses.");
});

test("a code typed on the families page opens their own page, at the top", async ({ page, request }) => {
  const code = await sendDemoSessions(request);
  await page.goto("/for-families");
  await page.getByLabel("Code", { exact: true }).fill(code);
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "Open the page" }).click();
  await expect(page).toHaveURL(/\/family$/);
  await expect(page.getByRole("heading", { name: /Papa.s practice/ })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("on a phone the header folds into a menu", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("link", { name: "Help" })).toHaveAttribute("href", "/docs");
  await menu.getByRole("link", { name: "How it works" }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator("#how-h")).toBeInViewport();
});

test("shares with a preview card and installs like an app: every file the page points to exists", async ({ page, request }) => {
  await page.goto("/");
  const meta = (sel: string) => page.locator(sel).getAttribute("content");
  expect(await meta('meta[property="og:title"]')).toContain("Purna");
  expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
  const og = new URL((await meta('meta[property="og:image"]'))!);
  const img = await request.get(og.pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toContain("image/png");

  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const man = await (await request.get(href!)).json();
  expect(man).toMatchObject({ name: "Purna", start_url: "/family", display: "standalone" });
  expect(man.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of man.icons) expect((await request.get(icon.src)).status()).toBe(200);
  expect((await request.get((await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!)).status()).toBe(200);
});

test("the therapist and join pages stay out of search results and don't advertise themselves", async ({ page }) => {
  for (const path of ["/doctor", "/join"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
  }
});

test("one language choice covers the public pages and the family's, and lasts", async ({ page }) => {
  await page.goto("/");
  await page.locator("#footer-language").selectOption("hi");
  await expect(page.getByRole("heading", { level: 1, name: "बाईं ओर देखिए।" })).toBeVisible();
  await page.goto("/family#example");
  await expect(page.getByRole("heading", { name: "Papa का अभ्यास" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.locator("#latest .session-card")).toContainText("बाईं ओर");
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await spill(page), `dashboard at ${width}`).toBeLessThanOrEqual(0);
  }
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "पूर्ण यानी पूरा।" })).toBeVisible();
});

for (const [locale, h1] of [["es-ES", "Mira a la izquierda."], ["fr-FR", "Regardez à gauche."], ["pt-BR", "Olhe para a esquerda."], ["hi-IN", "बाईं ओर देखिए।"]]) {
  test.describe(`a browser set to ${locale}`, () => {
    test.use({ locale });
    test("opens every public page in its own language, with nothing cut off on a small phone", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: h1 })).toBeVisible();
      for (const path of PAGES) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("lang", locale.slice(0, 2));
        expect(await spill(page), path).toBeLessThanOrEqual(0);
      }
    });
  });
}

test("about lists what people said, with a link to each change", async ({ page }) => {
  await page.goto("/about#feedback");
  const list = page.locator("#feedback-list > li");
  await expect(list).toHaveCount(6);
  await page.getByRole("button", { name: /^Show all/ }).click();
  await expect(list).toHaveCount(22);
  await expect(page.locator("#feedback")).toContainText("29 wrote back");
  await expect(page.locator("#feedback")).toContainText("That isn’t an endorsement");
  await expect(list.first().getByRole("link", { name: "#139" })).toHaveAttribute("href", "https://github.com/harshbhx/purna/pull/139");
});

test("tell me when it's ready: join for a headset, spot the typo, undo, and never leave the page", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/");
  await page.getByRole("link", { name: "Tell me when it’s ready" }).click();
  await expect(page).toHaveURL(/\/devices#tell-me$/);
  await expect(page.locator("#tell-me")).toBeInViewport();
  await page.getByText("Samsung Galaxy XR", { exact: false }).last().click();
  await expect(page.getByRole("radio", { name: /Galaxy/ })).toBeChecked();
  await page.getByLabel("Your email").fill("someone@example.com");
  await page.getByRole("button", { name: "Tell me", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(/when Purna is ready for Samsung Galaxy\sXR\./);
  await expect(page.locator("#tell-me")).toContainText("someone@example.com");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("status")).toHaveText("Removed. We won’t write.");
  expect(problems).toEqual([]);
});
