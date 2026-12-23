// The live site in a real Chrome: after every deploy and once a day (.github/workflows/live.yml), or by hand with
// `npm run look`. It only reads. LIVE_URL points it at another address.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e-live",
  timeout: 90_000,
  workers: 1,
  retries: 1,                                                   // one more try: this runs over the real internet
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  outputDir: "./test-results/live",
  use: {
    baseURL: process.env.LIVE_URL ?? "https://purna.byharsh.cv",
    channel: "chrome",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },   // runners have no GPU: 3D is drawn in software
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
    { name: "laptop", use: { viewport: { width: 1440, height: 900 }, channel: "chrome" } },
  ],
});
