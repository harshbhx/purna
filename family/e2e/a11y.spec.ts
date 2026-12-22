// Accessibility: axe-core (WCAG 2.1 A and AA rules) on every screen, light and dark.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { pairFamily } from "./helpers";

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
      test.setTimeout(90_000);
      for (const path of ["/", "/for-families", "/for-therapists", "/devices", "/about", "/xr", "/family"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        if (path === "/") await page.getByRole("slider").click();      // with the line test answered
        await page.waitForTimeout(300);
        await scan(page, path);
      }
      if (isMobile) {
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

    test("the home page in Hindi", async ({ page }) => {
      await page.goto("/");
      await page.locator("#footer-language").selectOption("hi");
      await expect(page.locator("html")).toHaveAttribute("lang", "hi");
      await scan(page, "home in Hindi");
    });

    test("the example dashboard and a session", async ({ page }) => {
      await page.goto("/family#example");
      await expect(page.getByRole("heading", { name: /Papa.s practice/ })).toBeVisible();
      await scan(page, "example dashboard");
      await page.locator("#see-latest").click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: /Details for the therapist/ }).click();
      await scan(page, "session dialog", "[role=dialog]");
    });

    test("a family's dashboard, its dialogs, and the therapist view", async ({ page, request, browser }) => {
      const key = await pairFamily(request, "Ba");
      await page.goto(`/join#k=${key}`);
      await expect(page.getByRole("heading", { name: /Ba.s practice/ })).toBeVisible();
      await scan(page, "family dashboard");

      await page.getByRole("button", { name: /Share with doctor/ }).click();
      await page.getByRole("button", { name: "Make a 7-day link" }).click();
      const link = (await page.locator("#share-new .linkbox").textContent())!;
      await scan(page, "share dialog", "[role=dialog]");
      await page.keyboard.press("Escape");

      for (const name of [/Invite family/, /Add a round by hand/, /Delete everything/]) {
        await page.getByRole("button", { name }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await scan(page, `${name} dialog`, "[role=dialog]");
        await page.keyboard.press("Escape");
      }

      const ctx = await browser.newContext({ colorScheme: scheme, reducedMotion: "reduce" });
      const doctor = await ctx.newPage();
      await doctor.goto(new URL(link).pathname + new URL(link).hash);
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

    test("the example dashboard in Hindi", async ({ page }) => {
      await page.goto("/family#example");
      await page.getByRole("combobox", { name: "Language" }).selectOption("hi");
      await expect(page.getByRole("heading", { name: "Papa का अभ्यास" })).toBeVisible();
      await scan(page, "example dashboard in Hindi");
    });

    test("the help pages and the guides", async ({ page }) => {
      test.setTimeout(150_000); // each one scanned
      // Every kind of page, and everything a page can hold: boxes, tables, formulas, code, the glossary, drawings, the line to try.
      for (const path of ["/docs", "/docs/safety", "/docs/carers", "/docs/clinicians", "/docs/measures", "/docs/glossary", "/docs/privacy", "/docs/results", "/docs/architecture", "/guides", "/guides/eating-half-the-plate", "/guides/when-they-dont-know", "/guides/meals-pills-and-reading", "/guides/how-therapists-test-for-neglect"]) {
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
