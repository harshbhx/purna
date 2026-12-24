// End-to-end: real Chrome against `wrangler dev` with a fresh local D1 (docs/06-TESTING.md §4).
import { defineConfig, devices } from "@playwright/test";

/** Two copies of the site can be tested at once, each on its own port. */
const PORT = Number(process.env.E2E_PORT ?? 8799);

export default defineConfig({
  testDir: "./e2e",
  testIgnore: "headsets.spec.ts",                                            // a suite of its own: playwright.headsets.config.ts
  timeout: 30_000,
  fullyParallel: true,                                                       // so CI can deal out the tests of one file to several machines
  workers: 1,                                                                // and still one at a time on each: they share a server
  retries: process.env.CI ? 1 : 0,
  // In CI, "list" shows each test as it finishes, so a slow or stuck one is visible in the log.
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    // Runners have no GPU. Newer Chrome no longer falls back to software WebGL by itself, and without WebGL the 3D
    // glasses view on /play and the headset view on /xr can't run; this flag turns the fallback back on.
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    // The part that works without the internet has a test of its own (offline.spec.ts). Everywhere else it would only stand
    // between a test and the server.
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
    { name: "desktop", use: { viewport: { width: 1280, height: 900 }, channel: "chrome" } },
  ],
  webServer: {
    command: `npx vite build --logLevel warn && rm -rf .tmp/e2e-state && npx wrangler d1 migrations apply purna --local --persist-to .tmp/e2e-state && npx wrangler dev --port ${PORT} --persist-to .tmp/e2e-state --show-interactive-dev-session=false`,
    url: `http://localhost:${PORT}/api/v1/health`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
  },
});
