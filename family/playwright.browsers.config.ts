// The same rounds and pages in the engines Purna isn't written in: Safari's, on an iPhone and an iPad, and Firefox's. Many
// families will open a link on an iPhone, where every browser is Safari underneath (docs/06-TESTING.md §4).
//   npx playwright install webkit firefox && npx playwright test -c playwright.browsers.config.ts --project=iphone
import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

// Chrome's own settings stay behind.
const { channel: _chrome, launchOptions: _flags, ...use } = base.use ?? {};

export default defineConfig({
  ...base,
  // A headset's page has its own suite, and these three never open in one; the other is about the shell, not a browser.
  testIgnore: ["headsets.spec.ts", "xr.spec.ts", "install-scripts.spec.ts"],
  timeout: 60_000,
  use,
  projects: [
    { name: "iphone", use: { ...devices["iPhone 15"] } },
    { name: "ipad", use: { ...devices["iPad Pro 11"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1280, height: 900 }, launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true } } } },
  ],
});
