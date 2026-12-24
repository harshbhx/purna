// A whole sitting on every headset we can pretend to have (docs/06-TESTING.md §4): `npm run headsets`. Apart from the other
// browser tests, because it's a suite of its own with a result of its own (web/public/data/headsets.json).
import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const PORT = Number(process.env.HEADSETS_PORT ?? 8815);

export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: "headsets.spec.ts",
  timeout: 120_000,
  fullyParallel: true,                             // still one at a time (workers: 1), but CI can deal the tests of one file to two machines
  reporter: [["list"], ...(process.env.CI ? [["github"], ["html", { open: "never" }]] as [string, unknown?][] : []), ["./e2e/headsets/result.ts"]] as [string, unknown?][],
  use: { ...base.use, baseURL: `http://localhost:${PORT}`, trace: "off", screenshot: "off" },
  projects: [{ name: "headsets", use: { channel: "chrome" } }],
  webServer: {
    command: `npx vite build --logLevel warn && rm -rf .tmp/headsets-state && npx wrangler d1 migrations apply purna --local --persist-to .tmp/headsets-state && npx wrangler dev --port ${PORT} --inspector-port ${PORT + 500} --persist-to .tmp/headsets-state --show-interactive-dev-session=false`,
    url: `http://localhost:${PORT}/api/v1/health`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
  },
});
