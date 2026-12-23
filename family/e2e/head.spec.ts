// "Turn with your head" on /play, with Chrome's stand-in camera showing a made-up head that turns to its left and to its
// right (scripts/make-head.mjs: nobody's photo). The real camera code, face tracker, security headers and table.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { finishRound, keepSettings, watchConsole } from "./helpers";

const tmp = join(process.cwd(), ".tmp"), clip = join(tmp, "made-up-head.y4m");
mkdirSync(tmp, { recursive: true });
writeFileSync(clip, gunzipSync(readFileSync(join(process.cwd(), "e2e/fixtures/made-up-head.y4m.gz"))));

test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${clip}`] } });

test.skip(({ browserName }) => browserName !== "chromium", "only Chrome has a stand-in camera, and lets a test answer its question");
test.beforeEach(async ({ page }) => {
  await keepSettings(page, {});
  await page.addInitScript(() => {
    // Keeps hold of the camera the page opens, to see it go off again.
    const m = navigator.mediaDevices, open = m.getUserMedia.bind(m);
    m.getUserMedia = async (c) => { const s = await open(c); (window as unknown as { cam: MediaStreamTrack }).cam = s.getTracks()[0]; return s; };
  });
});
const camera = (page: Page) => page.evaluate(() => (window as unknown as { cam?: MediaStreamTrack }).cam?.readyState ?? "never opened");

test("the table follows a head as it turns, and the camera goes off with the round", async ({ page, context }, info) => {
  test.skip(info.project.name === "phone", "once is enough: the drawing and the tracker share two slow processors here");
  test.setTimeout(150_000);
  await context.grantPermissions(["camera"]);
  const problems = watchConsole(page);
  await page.goto("/play");
  await expect(page.locator("#head-says")).toContainText("the picture never leaves this device");
  expect(await camera(page)).toBe("never opened");
  await page.locator("#head-on").check();
  await expect(page.locator("#play-head")).toHaveAttribute("data-state", "on", { timeout: 60_000 });
  expect(await camera(page)).toBe("live");
  await page.locator("#play-start").click();
  await expect(page.locator("#play-says")).toHaveText("Light every whole lamp. Turn your head to look around.");
  const yaw = async () => Number(await page.locator("#play-table").getAttribute("data-yaw"));
  await expect.poll(yaw, { timeout: 60_000, message: "turned to its own left" }).toBeGreaterThan(8);
  await expect.poll(yaw, { timeout: 60_000, message: "and to its own right" }).toBeLessThan(-8);
  await finishRound(page);
  expect(await camera(page)).toBe("ended");
  expect(problems).toEqual([]);
});

test("without permission it says so, and the round is there all the same", async ({ page }) => {
  const problems = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  await page.goto("/play");
  await page.locator("#head-on").focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#head-says")).toContainText("The camera is blocked for this page");
  await expect(page.locator("#head-on")).not.toBeChecked();
  expect(await problems()).toEqual([]);
  await page.locator("#play-start").click();
  await expect(page.locator("#play-says")).toHaveText("Light every whole lamp. Drag to look around.");
  await page.locator("#play-pause").click();
  await expect(page.getByRole("switch", { name: "Turn with your head" })).toBeVisible();
  expect(await problems()).toEqual([]);
});

test("only /play may use the camera", async ({ request }) => {
  expect((await request.get("/play")).headers()["permissions-policy"]).toContain("camera=(self)");
  for (const path of ["/", "/family", "/doctor", "/xr"]) expect((await request.get(path)).headers()["permissions-policy"], path).toContain("camera=()");
});
