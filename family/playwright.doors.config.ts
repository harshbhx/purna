// Several people, several devices, one page: real browsers against `wrangler dev` with a database of its own.
import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 8799), STATE = ".tmp/doors-state";

export default defineConfig({
  testDir: "./e2e-doors",
  timeout: 150_000,
  fullyParallel: true,
  workers: Number(process.env.WORKERS ?? 3),
  retries: 0,
  reporter: "list",
  expect: { timeout: 12_000 },
  use: { baseURL: `http://localhost:${PORT}`, channel: "chrome", trace: "off", screenshot: "off", actionTimeout: 15_000 },
  webServer: {
    command: `rm -rf ${STATE} && npx wrangler d1 migrations apply purna --local --persist-to ${STATE} && npx wrangler dev --port ${PORT} --persist-to ${STATE} --show-interactive-dev-session=false`,
    url: `http://localhost:${PORT}/api/v1/health`,
    timeout: 180_000,
    reuseExistingServer: false,
    stdout: "ignore",
  },
});
