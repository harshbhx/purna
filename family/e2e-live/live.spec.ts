// Can someone use Purna right now? Every page a person starts from opens without an error, a round can be played to its
// flower, and nothing is sent to Purna's server on the way. The pictures go to live-pictures/, kept for a week on GitHub.
import { expect, test as base, type Page } from "@playwright/test";
import { lightSome } from "../e2e/helpers";

const test = base.extend<{ look: (name: string) => Promise<void> }>({
  // Every test: no error in the page, nothing missing, and no writing to the real database.
  page: async ({ page }, use) => {
    const wrong: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") wrong.push(m.text()); });
    page.on("pageerror", (e) => wrong.push(String(e)));
    page.on("response", (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
    await page.route(/\/api\//, (r) => {
      if (r.request().method() === "GET") return r.continue();
      wrong.push(`${r.request().method()} ${r.request().url()} (stopped: this only reads)`);
      return r.abort();
    });
    await use(page);
    expect(wrong).toEqual([]);
  },
  look: async ({ page }, use, info) => {
    await use(async (name) => { await page.screenshot({ path: `live-pictures/${info.project.name}-${name}.jpg`, quality: 80 }); });
  },
});

// While a saved version is live, the front door leads there, and today's pages have nothing to say.
test.beforeEach(async ({ request }) => {
  const front = await request.get("/", { maxRedirects: 0 });
  test.skip(front.status() !== 200, "a saved version is live");
});

/** A point of the film, from 0 at its start to 1 at its end. */
const film = async (page: Page, p: number) => {
  await page.evaluate((k) => { const s = document.getElementById("story")!; window.scrollTo({ top: s.offsetTop + k * (s.offsetHeight - innerHeight), behavior: "instant" }); }, p);
  await page.waitForTimeout(1500);
};

test("the home page: the plate, his whole home, the flower", async ({ page, look }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("He left half his plate.");
  await expect(page.locator("#story")).toHaveAttribute("data-on", "true", { timeout: 30_000 });
  await page.waitForTimeout(800);
  await look("home");
  await film(page, 0.4);
  await look("home-turned");
  await film(page, 0.79);
  await look("home-whole");
  await film(page, 1);
  await expect(page.locator("#honest-label")).toBeInViewport();
  await look("home-flower");
});

test("a round, played to its flower", async ({ page, look }) => {
  const table = page.locator("#play-table"), lit = async () => Number(await table.getAttribute("data-lit"));
  const press = async () => { await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); };
  await page.goto("/play");
  await expect(table.locator("canvas")).toBeVisible();
  await look("play");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(table).toBeFocused();
  for (let i = 0; i < 8 && (await lit()) < 1; i++) await press();
  await expect(page.locator("[data-stage=task]")).toBeVisible({ timeout: 15_000 });
  await lightSome(page, 4);
  await look("play-round");
  await page.locator("#play-pause").click();
  await page.locator("#play-finish").click();
  await page.locator("#comfort-fine").click();
  await expect(page.locator("#result-h")).toHaveText(/^You found \d (of 4 on the left and \d of 4 on the right|on the (left\. The right|right\. The left) is still waiting)\.$/);
  await page.waitForTimeout(2500);                              // the petals open one by one
  await look("play-flower");
});

test("the example family, tab by tab", async ({ page, look }) => {
  await page.goto("/family#example");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForTimeout(1200);
  await look("family-today");
  for (const tab of ["Rounds", "Therapist", "Family"]) {
    await page.locator("nav:visible").getByRole("link", { name: new RegExp(`^${tab}`) }).click();
    await expect(page.locator("#tab-h")).toBeFocused();
    await page.waitForTimeout(600);
    await look(`family-${tab.toLowerCase()}`);
  }
});

test("the example clinic", async ({ page, look }) => {
  await page.goto("/doctor#demo");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await look("therapist-people");
  await page.goto("/doctor#demo/papa");
  await expect(page.locator("#demo-banner")).toContainText("not a real person");
  await page.waitForTimeout(1500);
  await look("therapist");
});

test("the headset's page, the guides, the help", async ({ page, look }) => {
  for (const [path, name] of [["/xr", "headset"], ["/for-families", "families"], ["/for-therapists", "therapists"], ["/guides", "guides"], ["/docs", "help"], ["/science", "science"], ["/brand", "brand"], ["/results", "results"], ["/pilot", "pilot"], ["/trust", "trust"], ["/partners", "partners"], ["/paper", "paper"], ["/testers", "testers"]] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.waitForTimeout(700);
    await look(name);
  }
});

test("the hackathon version still opens", async ({ page, look }) => {
  await page.goto("/hackathon");
  await expect(page.getByRole("region", { name: "Saved version" })).toContainText("hackathon, 7 December 2026");
  await page.waitForTimeout(1500);
  await look("hackathon");
});
