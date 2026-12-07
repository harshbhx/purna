import { expect, test } from "@playwright/test";
import { sendDemoSessions, watchConsole } from "./helpers";

test("home explains Purna, plays the night table once, and ships a strict CSP", async ({ page }) => {
  const problems = watchConsole(page);
  const res = await page.goto("/");
  const csp = res!.headers()["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Look left. Practice noticing the left side, at home.");
  await expect(page.locator("#hero-table svg[role=img]")).toBeVisible();
  await expect(page.locator("#hero-table .nt-lamp")).toHaveCount(24);
  await expect(page.locator("#hero-caption")).toHaveText(/right side lights first/);
  await expect(page.locator("#hero-table .nt-lamp.lit")).toHaveCount(12, { timeout: 15_000 });
  await expect(page.locator("#hero-caption")).toHaveText("The head turns, and the table is whole.");
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
  await expect(page.getByText(/^A practice tool, not a medical device\./).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Read the safety guide" })).toHaveAttribute("href", "/docs#safety");
  expect(problems).toEqual([]);
});

test("the landing shows a live replay, real previews, five steps, and never scrolls sideways", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#landing-replay svg text.order").first()).toHaveText("1");
  await expect(page.locator("#family-preview .session-card")).toContainText("Found");
  await expect(page.locator("#family-preview svg polyline")).toHaveCount(2);
  await expect(page.locator("#doctor-preview tbody tr")).toHaveCount(5);
  await expect(page.getByText(/^Step \d$/)).toHaveCount(5);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `width ${width}`).toBe(0);
  }
});

test("every form field has a label", async ({ page }) => {
  await page.goto("/");
  const unlabelled = await page.$$eval("input, textarea", (els) =>
    els.filter((e) => !(e.id && document.querySelector(`label[for="${e.id}"]`))).map((e) => e.outerHTML));
  expect(unlabelled).toEqual([]);
});

test("with reduced motion the table is shown whole at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("#hero-table .nt-lamp.lit")).toHaveCount(12);
  await expect(page.locator("#hero-caption")).toHaveText("The head turns, and the table is whole.");
  await expect(page.getByRole("button", { name: "Play again" })).toBeHidden();
});

test("See an example opens a labelled demo dashboard and a session replay", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/");
  await page.getByRole("button", { name: "See an example" }).first().click();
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
  await page.goto("/");
  await page.getByLabel("Code", { exact: true }).fill("DIYA-2222");
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "See their practice" }).click();
  await expect(page.getByRole("alert")).toHaveText("We couldn't find that code. Check it on the glasses.");
});

test("the hero's buttons lead to the code form and the example", async ({ page }) => {
  await page.goto("/");
  await page.locator(".hero-actions").getByRole("link", { name: "I have a code" }).click();
  await expect(page.getByLabel("Code", { exact: true })).toBeInViewport();
  await page.locator("#pair").getByRole("button", { name: "See an example" }).click();
  await expect(page.getByRole("heading", { name: /Papa.s practice/ })).toBeInViewport();
});

test("after pairing, the dashboard opens at the top", async ({ page, request }) => {
  const code = await sendDemoSessions(request);
  await page.goto("/");
  await page.getByLabel("Code", { exact: true }).fill(code);
  await page.getByLabel("What do you call them?").fill("Papa");
  await page.getByRole("button", { name: "See their practice" }).click();
  await expect(page.getByRole("heading", { name: /Papa.s practice/ })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("on a phone the header folds into a menu", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/docs");
  await menu.getByRole("link", { name: "How it works" }).click();
  await expect(menu).toBeHidden();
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
  expect(man).toMatchObject({ name: "Purna Family", start_url: "/", display: "standalone" });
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

test("the family dashboard switches to Hindi, keeps it after a reload, and never scrolls sideways", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "See an example" }).first().click();
  await page.getByRole("combobox", { name: "Language" }).selectOption("hi");
  await expect(page.getByRole("heading", { name: "Papa का अभ्यास" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.locator("#latest .session-card")).toContainText("बाईं ओर");
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `width ${width}`).toBeLessThanOrEqual(0);
  }
  await page.reload();
  // The landing page keeps the language too, so its button is in Hindi now.
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `landing ${width}`).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "एक उदाहरण देखें" }).first().click();
  await expect(page.getByRole("heading", { name: "Papa का अभ्यास" })).toBeVisible();
});

test("try a round: light the whole lamps and read the summary a therapist would get", async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto("/");
  await expect(page.locator("#honest-label")).toContainText("Not yet tried with patients.");
  await expect(page.getByRole("link", { name: "Watch the 3-minute video" })).toHaveAttribute("href", /youtu\.be/);
  await page.locator(".hero-actions").getByRole("link", { name: "Try a round" }).click();
  const round = page.locator("#try-round");
  await expect(round).toBeInViewport();
  await expect(round.getByText("0 of 6 whole lamps lit")).toBeVisible();
  // A chipped lamp never lights; it is marked as chipped instead.
  await round.getByRole("button", { name: /^Chipped lamp, gap on the/ }).first().click();
  await expect(round.getByRole("button", { name: "Lit lamp" })).toHaveCount(0);
  // The keyboard works too: focus the first whole lamp and press Enter.
  await round.getByRole("button", { name: "Whole lamp" }).first().focus();
  await page.keyboard.press("Enter");
  await expect(round.getByText("1 of 6 whole lamps lit")).toBeVisible();
  for (let i = 0; i < 5; i++) await round.getByRole("button", { name: "Whole lamp" }).first().click();
  await expect(page.locator("#try-result")).toContainText("You lit 6 of 6 whole lamps");
  await expect(page.locator("#try-result")).toContainText("0.00, in the middle");
  await expect(page.locator("#try-result")).toContainText("never as a diagnosis");
  await round.getByRole("button", { name: "Try again" }).click();
  await expect(round.getByText("0 of 6 whole lamps lit")).toBeVisible();
  expect(problems).toEqual([]);
});

test("the landing names who shaped it, links each change, and says what isn't known", async ({ page }) => {
  await page.goto("/");
  const list = page.locator("#feedback-list > li");
  await expect(list).toHaveCount(22);
  await expect(page.locator("#feedback")).toContainText("21 of them wrote back");
  await expect(page.locator("#feedback")).toContainText("not an endorsement");
  await expect(list.first().getByRole("link", { name: "Pull request 139" })).toHaveAttribute("href", "https://github.com/harshbhx/purna/pull/139");
  await expect(page.locator("#glasses")).toContainText("It shares your view");
  await expect(page.locator("#limits")).toContainText("It hasn't been tried with patients, and past treatments for neglect");
  await expect(page.locator("#limits")).toContainText("designed with clinicians");
  await expect(page.locator("#honest-label")).toContainText("Free and open source; nothing is for sale.");
  await expect(page.locator("#limits")).toContainText("401 automated tests");
});
