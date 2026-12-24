// Nothing goes live unless its tests pass: on Cloudflare the build runs them first, and ends at the first that fails.
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { stamp } from "../scripts/stamp";
import { around, FIRST, testsFirst, waits } from "../scripts/tests-first";

afterEach(() => { vi.unstubAllEnvs(); });

describe("a build on Cloudflare", () => {
  it("runs the types and every unit test before it builds", () => {
    vi.stubEnv("WORKERS_CI", "1"); const ran: string[] = [];
    testsFirst((c) => { ran.push(c); }, () => false).buildStart();
    expect(ran).toEqual(["npm run typecheck", "npm test", "npm run test:web"]);
    const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts as Record<string, string>;
    for (const c of FIRST) expect(scripts[c.replace(/^npm (run )?/, "")], c).toBeTruthy();
  });
  it("ends at the first that fails, so what was live stays live", () => {
    vi.stubEnv("WORKERS_CI", "1"); const ran: string[] = [];
    expect(() => testsFirst((c) => { ran.push(c); if (c === "npm test") throw new Error("1 failed"); }, () => false).buildStart()).toThrow("1 failed");
    expect(ran).toEqual(["npm run typecheck", "npm test"]);
  });
  it("doesn't tell the tests that they stand in a build for production: they'd fail there, and nothing would go live again", () => {
    expect(around({ WORKERS_CI: "1", NODE_ENV: "production", PATH: "/bin" })).toEqual({ PATH: "/bin" });
  });
  it("doesn't wait on a bad day: for a saved version put in front of everyone, or a commit whose first line ends with [now]", () => {
    expect([waits("hackathon", "Show everyone the hackathon version of the site"), waits("today", "Take the page down [now]\n\nIt leaks.\n")]).toEqual([false, false]);
    // Only there. A commit that speaks about it waits like any other.
    for (const said of ["Merge pull request #1", "", "Leave a way out\n\nA commit with [now] goes out at once.", "Say what [now] does"]) expect(waits("today", said), said).toBe(true);
    vi.stubEnv("WORKERS_CI", "1"); const ran = vi.fn(), wrote = vi.spyOn(console, "log").mockImplementation(() => {});
    testsFirst(ran, () => true).buildStart(); expect(ran).not.toHaveBeenCalled(); expect(wrote).toHaveBeenCalledOnce(); wrote.mockRestore();
  });
  it("says which commit it was made from, where the workflows that look at the live site read it", () => {
    const wrote: unknown[] = [], at = (commit?: string) => { (stamp(commit).generateBundle as () => void).call({ emitFile: (f: unknown) => { wrote.push(f); } }); return wrote.pop(); };
    expect(at("0123456789abcdef0123456789abcdef01234567")).toEqual({ type: "asset", fileName: "commit.txt", source: "0123456789abcdef0123456789abcdef01234567\n" });
    expect(at("")).toMatchObject({ fileName: "commit.txt", source: expect.not.stringMatching(/^[0-9a-f]{40}/) });
    for (const flow of ["live", "switch-version"]) expect(readFileSync(`../.github/workflows/${flow}.yml`, "utf8"), flow).toContain("https://purna.byharsh.cv/commit.txt");
  });
  it("is a plain build everywhere else", () => {
    vi.stubEnv("WORKERS_CI", ""); const ran = vi.fn();
    testsFirst(ran).buildStart(); expect(ran).not.toHaveBeenCalled();
    expect(readFileSync("vite.config.ts", "utf8")).toMatch(/plugins: \[testsFirst\(\), /);
  });
});
