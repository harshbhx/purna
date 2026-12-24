// Every push to main is built on Cloudflare and goes live by itself. There, and only there, the types and every unit test run
// before the build. If one of them fails, the build ends, and whatever was live stays live.
// Anywhere else a build is only a build: CI and people run the tests themselves.
import { execSync } from "node:child_process";
import type { Plugin } from "vite";

export const FIRST = ["npm run typecheck", "npm test", "npm run test:web"];

/** What the tests may know of the build they stand in. Not that this is Cloudflare, so a test that builds something can't start
 *  the tests again, and not that a build is for production: React leaves out there what its tests need. */
export function around(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const { WORKERS_CI: _cloudflare, NODE_ENV: _production, ...rest } = env;
  return rest;
}
const run = (command: string) => { execSync(command, { stdio: "inherit", env: around(process.env) }); };

export function testsFirst(go: (command: string) => void = run): Plugin & { buildStart: () => void } {
  return { name: "purna-tests-first", apply: "build", enforce: "pre", buildStart() { if (process.env.WORKERS_CI) FIRST.forEach(go); } };
}
