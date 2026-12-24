// Accessibility: axe-core (WCAG 2.1 A and AA rules) on every screen, light and dark.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { familyTab, finishRound, keepIt, keepSettings, pairFamily, shareAlong, therapistLink } from "./helpers";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function scan(page: Page, what: string, include?: string) {
  const builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder.include(include);
  const { violations } = await builder.analyze();
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join("\n  ")}`);
  expect(report, `${what}\n${report.join("\n")}`).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme, contextOptions: { reducedMotion: "reduce" } });

    test("every public page, and the phone menu", async ({ page, isMobile }) => {
      test.setTimeout(150_000);
      for (const path of ["/", "/for-families", "/for-therapists", "/science", "/devices", "/look", "/along", "/about", "/updates", "/brand", "/results", "/pilot", "/trust", "/partners", "/paper", "/testers", "/words", "/xr", "/family", "/nowhere"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (path === "/science") await page.getByRole("slider").click();      // with the line test answered
        await page.waitForTimeout(300);
        await scan(page, path);
      }
      if (isMobile) {
        await page.goto("/");
        await page.getByRole("button", { name: "Menu" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await scan(page, "menu", "[role=dialog]");
      }
    });

    test("the install page, with its warning before the zip", async ({ page }) => {
      await page.goto("/install");
      await expect(page.getByRole("heading", { level: 1, name: "Open Purna in Lens Studio" })).toBeVisible();
      await page.getByRole("button", { name: /Download the zip/ }).click();
      await expect(page.getByText("You're about to download Purna-Lens.zip")).toBeVisible();
      await scan(page, "install");
    });

    test("watching along: the letters, the sign, and the table while a round is on", async ({ page, browser }) => {
      const other = await (await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce", viewport: page.viewportSize() })).newPage();
      await keepSettings(page, { view: "drawing", hintDelayS: 60 });
      await page.goto("/play");
      await other.goto(`/along#${await shareAlong(page)}`);
      await expect(page.locator("#along-card")).toContainText("1 person is watching.");
      await scan(page, "the card with the letters", "[role=dialog]");
      await page.keyboard.press("Escape");
      await page.locator("#play-start").click();
      await expect(other.locator("#along-found")).toHaveText("0 of 8 found");
      await scan(page, "the round, with the sign on it");
      await scan(other, "the table that's watched");
      await other.locator("#along-pause").click();
      await expect(page.locator("#paused-h")).toBeVisible();
      await scan(page, "paused by whoever watches", "[role=dialog]");
      await scan(other, "the table that's watched, paused");
      await other.context().close();
    });

    test("the home page in Hindi", async ({ page }) => {
      await page.goto("/?lang=hi");
      await expect(page.locator("html")).toHaveAttribute("lang", "hi");
      await scan(page, "home in Hindi");
    });

    test("a family's page and its dialogs, then the therapist's", async ({ page, request, browser }) => {
      test.setTimeout(120_000);
      const key = await pairFamily(request, "Ba");
      await page.goto(`/join#k=${key}`);
      await expect(page.getByRole("heading", { level: 1, name: "Ba’s practice" })).toBeVisible();
      await scan(page, "the family's page");
      const link = await therapistLink(page);
      await scan(page, "a link, ready to show");
      await familyTab(page, "Family");
      for (const name of ["Show the invite", "Add a round by hand", "Delete everything"]) {
        await page.getByRole("button", { name }).click();
        await page.waitForTimeout(250);
        await scan(page, name);
        if (await page.getByRole("dialog").count()) await page.keyboard.press("Escape");
      }

      const ctx = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
      const doctor = await ctx.newPage();
      await doctor.goto(link.pathname + link.hash);
      await expect(doctor.getByRole("heading", { name: "Ba: Purna practice" })).toBeVisible();
      await scan(doctor, "therapist view");
      await doctor.getByRole("button", { name: "Choose it yourself" }).click();
      await doctor.locator("#search-steps").click();
      await doctor.locator("#search-numbers").click();
      await doctor.locator("#findings-list").getByText("The rule").first().click();
      await scan(doctor, "therapist view: choosing the next round, with the search in words");
      await doctor.getByRole("button", { name: "Rename or remove", exact: true }).click();
      await expect(doctor.getByRole("dialog")).toBeVisible();
      await scan(doctor, "therapist view: renaming someone", "[role=dialog]");
      await ctx.close();
    });

    test("a page that's only on this device: the switch, the front door, what the family sees and what the therapist does", async ({ page }) => {
      test.setTimeout(90_000);
      await page.goto("/family");
      await expect(page.locator("#own")).toBeVisible();
      await scan(page, "the front door, with a copy to open");
      await page.locator("#copy-file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
      await expect(page.locator("#own").getByRole("alert")).toBeVisible();
      await scan(page, "a file that isn't a copy");
      await keepSettings(page, { view: "drawing" });
      await page.goto("/play");
      await page.getByRole("button", { name: "Start" }).click();
      await finishRound(page);
      await scan(page, "after a first round");
      await keepIt(page);
      await page.getByRole("switch", { name: "Only on this device" }).click();
      await scan(page, "saving it here");
      await page.getByLabel("Who played?").fill("Ba");
      await page.locator("#save-go").click();
      await expect(page.locator("#next-one")).toBeVisible();
      await scan(page, "kept, and when the next one is");
      await page.getByRole("link", { name: "Open the page" }).click();
      await familyTab(page, "Therapist");
      await scan(page, "the therapist reads it here");
      await familyTab(page, "Family");
      await scan(page, "a copy instead of an invite");
      await page.goto("/doctor#here");
      await expect(page.locator("#here-banner")).toBeVisible();
      await scan(page, "the therapist's view of it");
    });

    test("a round in the browser: every step, on the live table and on the drawing", async ({ page }) => {
      test.setTimeout(120_000);
      for (const view of ["table", "drawing"]) {
        await page.goto("/play");
        await page.evaluate((v) => localStorage.setItem("purna.settings", JSON.stringify({ view: v })), view);
        await page.reload();
        await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
        await scan(page, `${view}: before a round`);
        await page.getByRole("button", { name: "Settings" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await scan(page, `${view}: settings`, "[role=dialog]");
        await page.getByRole("button", { name: "Done" }).click();
        await page.getByRole("button", { name: "Start" }).click();
        await scan(page, `${view}: practice`);
        await page.getByRole("button", { name: "Skip" }).click();
        await expect(page.locator("[data-stage=task]")).toBeVisible();
        await scan(page, `${view}: the round`);
        await page.locator("#play-pause").click();
        await scan(page, `${view}: paused`);
        await page.locator("#play-finish").click();
        await expect(page.locator("#feel-h")).toBeVisible();
        await scan(page, `${view}: how it felt`);
        await page.locator("#comfort-fine").click();
        await page.locator("#play-again").click();
        await page.locator("#play-pause").click();
        await page.locator("#play-finish").click();
        await expect(page.locator("#feel-found")).toBeVisible();
        await scan(page, `${view}: between two rounds`);
        await page.locator("#comfort-dizzy").click();
        await scan(page, `${view}: feeling dizzy`);
        await page.locator("#play-see").click();
        await expect(page.locator("#result-h")).toBeVisible();
        await page.getByText("All the numbers").click();
        await scan(page, `${view}: the result`);
      }
    });

    test("the example clinic: its list, and someone on each side", async ({ page }) => {
      await page.goto("/doctor#demo");
      await expect(page.locator(".people li")).toHaveCount(4);
      await scan(page, "example clinic");
      for (const id of ["rosa", "tom"]) {
        await page.goto(`/doctor#demo/${id}`);
        await page.reload();
        await expect(page.locator("#reference")).toBeVisible();
        await scan(page, `example clinic: ${id}`);
      }
    });

    test("a round and the example family in Gujarati", async ({ page }) => {
      await page.goto("/play?lang=gu");
      await expect(page.locator("html")).toHaveAttribute("lang", "gu");
      await expect(page.locator("#play-start")).toBeVisible();
      await scan(page, "a round in Gujarati");
      await page.goto("/family#example");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await scan(page, "the example in Gujarati");
    });

    test("the example family in Hindi", async ({ page }) => {
      await page.goto("/family?lang=hi#example");
      await expect(page.locator("html")).toHaveAttribute("lang", "hi");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await scan(page, "the example in Hindi");
    });

    test("the help pages and the guides", async ({ page }) => {
      test.setTimeout(150_000); // each one scanned
      // Every kind of page, and everything a page can hold: boxes, tables, formulas, code, the glossary, drawings, the line to try.
      for (const path of ["/docs", "/docs/safety", "/docs/carers", "/docs/clinicians", "/docs/measures", "/docs/glossary", "/docs/privacy", "/docs/results", "/docs/architecture", "/guides", "/guides/eating-half-the-plate", "/guides/when-they-dont-know", "/guides/meals-pills-and-reading", "/guides/how-therapists-test-for-neglect", "/guides/exercises-for-left-neglect", "/guides/prism-glasses-and-eye-patches", "/guides/looking-after-yourself"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await scan(page, `help: ${path}`);
      }
      await page.goto("/docs/safety");
      const all = page.getByText("All help");                     // on a phone the menu is folded away: open it
      if (await all.isVisible()) await all.click();
      await expect(page.getByRole("navigation", { name: "Help pages" })).toBeVisible();
      await scan(page, "help: menu open");
      await page.getByRole("button", { name: "Search help" }).click();
      await page.getByRole("searchbox").fill("delete");
      await expect(page.getByRole("list", { name: "Search results" })).toBeVisible();
      await scan(page, "help: search");
    });

    test("the error pages", async ({ page }) => {
      await page.goto("/doctor");
      await page.getByRole("button", { name: "Open", exact: true }).click();
      await expect(page.getByRole("alert")).toBeVisible();
      await scan(page, "therapist's page without a link");
      await page.goto("/join");
      await expect(page.locator("#out")).toBeVisible();
      await scan(page, "join without a key");
    });
  });
}
