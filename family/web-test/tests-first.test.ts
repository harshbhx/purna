// Nothing goes live unless its tests pass: on Cloudflare the build runs them first, and ends at the first that fails.
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { around, FIRST, testsFirst } from "../scripts/tests-first";

afterEach(() => { vi.unstubAllEnvs(); });

describe("a build on Cloudflare", () => {
  it("runs the types and every unit test before it builds", () => {
    vi.stubEnv("WORKERS_CI", "1"); const ran: string[] = [];
    testsFirst((c) => { ran.push(c); }).buildStart();
    expect(ran).toEqual(["npm run typecheck", "npm test", "npm run test:web"]);
    const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts as Record<string, string>;
    for (const c of FIRST) expect(scripts[c.replace(/^npm (run )?/, "")], c).toBeTruthy();
  });
  it("ends at the first that fails, so what was live stays live", () => {
    vi.stubEnv("WORKERS_CI", "1"); const ran: string[] = [];
    expect(() => testsFirst((c) => { ran.push(c); if (c === "npm test") throw new Error("1 failed"); }).buildStart()).toThrow("1 failed");
    expect(ran).toEqual(["npm run typecheck", "npm test"]);
  });
  it("doesn't tell the tests that they stand in a build for production: they'd fail there, and nothing would go live again", () => {
    expect(around({ WORKERS_CI: "1", NODE_ENV: "production", PATH: "/bin" })).toEqual({ PATH: "/bin" });
  });
  it("is a plain build everywhere else", () => {
    vi.stubEnv("WORKERS_CI", ""); const ran = vi.fn();
    testsFirst(ran).buildStart(); expect(ran).not.toHaveBeenCalled();
    expect(readFileSync("vite.config.ts", "utf8")).toMatch(/plugins: \[testsFirst\(\), /);
  });
});
