// Robots that use Purna the way people do on a bad day, for minutes or hours (docs/06-TESTING.md §4): `MINUTES=5 npm run monkey`.
// Several share one machine and its server; what goes wrong comes with a seed, a picture, and the shortest way there.
import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

const PORT = Number(process.env.MONKEY_PORT ?? 8830), chrome = { channel: "chrome", launchOptions: { args: ["--enable-unsafe-swiftshader"] } };
const { channel: _chrome, launchOptions: _flags, ...plain } = base.use ?? {};

export default defineConfig({
  ...base,
  testDir: "./e2e-monkey",
  testIgnore: [],
  workers: Number(process.env.ROBOTS ?? 3),
  retries: 0,
  reporter: [["list"]],
  use: { ...plain, baseURL: `http://localhost:${PORT}`, trace: "off", screenshot: "off" },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], ...chrome } },
    { name: "small", use: { ...devices["Pixel 7"], ...chrome, viewport: { width: 320, height: 568 } } },
    { name: "tablet", use: { ...devices["Galaxy Tab S4 landscape"], ...chrome } },
    { name: "laptop", use: { viewport: { width: 1280, height: 800 }, ...chrome } },
    // Somebody who has set the letters half as large again in the browser itself.
    { name: "large", use: { viewport: { width: 1280, height: 800 }, channel: "chrome", launchOptions: { args: [...chrome.launchOptions.args, "--blink-settings=defaultFontSize=24"] } } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1280, height: 800 }, headless: process.platform !== "linux" || !process.env.DISPLAY, launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true } } } },
    { name: "webkit", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
    command: `npx vite build --logLevel warn && rm -rf .tmp/monkey-state && npx wrangler d1 migrations apply purna --local --persist-to .tmp/monkey-state && npx wrangler dev --port ${PORT} --inspector-port ${PORT + 500} --persist-to .tmp/monkey-state --show-interactive-dev-session=false`,
    url: `http://localhost:${PORT}/api/v1/health`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
  },
});
