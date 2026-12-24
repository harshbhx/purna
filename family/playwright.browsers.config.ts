// The same rounds and pages in the engines Purna isn't written in: Safari's, on an iPhone and an iPad, and Firefox's. Many
// families will open a link on an iPhone, where every browser is Safari underneath (docs/06-TESTING.md §4).
//   npx playwright install webkit firefox && npm run test:browsers -- --project=iphone
// Safari's engine is Apple's own only on a Mac. Built for Linux it puts the focus on a link that's pressed, and Safari doesn't.
import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

// Chrome's own settings stay behind.
const { channel: _chrome, launchOptions: _flags, ...use } = base.use ?? {};
// The headsets have a suite of their own, the installers are about the shell, and what axe reads is the same in every engine.
const ELSEWHERE = ["headsets.spec.ts", "xr.spec.ts", "install-scripts.spec.ts", "versions.spec.ts", "a11y.spec.ts"], AXE = /pass axe/;
/** Journeys that set the size of the window themselves, or ask what an address leads to: on an iPad that's the iPhone's journey once more. */
const SAME = /every public page opens cleanly|nothing is cut off on a small phone|in Indian English|links in emails/;

export default defineConfig({
  ...base,
  testIgnore: ELSEWHERE,
  grepInvert: AXE,
  timeout: 60_000,
  use,
  projects: [
    { name: "iphone", use: { ...devices["iPhone 15"] } },
    // The same engine on a wider screen: what's laid out differently there, and what's played on it.
    { name: "ipad", testMatch: ["home.spec.ts", "play.spec.ts", "family.spec.ts", "doctor.spec.ts"], grepInvert: [AXE, SAME], use: { ...devices["iPad Pro 11"] } },
    // On Linux it can draw the table only where it has a screen, a pretended one too: xvfb-run -a npm run test:browsers -- --project=firefox
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1280, height: 900 }, headless: process.platform !== "linux" || !process.env.DISPLAY, launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true } } } },
  ],
});
