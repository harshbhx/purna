// Saved versions of the site: which addresses follow when one of them is made live (scripts/versions.ts).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { liveVersion, pagesIn, redirectsTo, SAVED } from "../scripts/versions";

const saved = join(__dirname, "../versions/hackathon"), web = join(__dirname, "../web");

describe("saved versions", () => {
  it("keeps the hackathon version, page by page", () => {
    expect(SAVED).toContain("hackathon");
    expect(pagesIn(saved)).toEqual(["/", "/docs", "/doctor", "/install", "/join", "/play"]);
  });
  it("shows today's site unless told otherwise, and stops the build at a version that isn't there", () => {
    expect(["today", ...SAVED]).toContain(liveVersion());
    expect(liveVersion("hackathon")).toBe("hackathon");
    expect(() => liveVersion("hackaton")).toThrow(/today, hackathon/);
  });
  it("sends every page of today's site somewhere that exists", () => {
    const today = pagesIn(web), lines = redirectsTo("hackathon", today, pagesIn(saved)).trim().split("\n");
    expect(lines).toHaveLength(today.length);
    expect(lines).toContain("/ /hackathon/ 302");
    expect(lines).toContain("/play /hackathon/play 302");
    expect(lines).toContain("/for-families /hackathon/ 302");       // a page it didn't have yet
    expect(redirectsTo("hackathon", ["/docs/safety", "/guides", "/guides/a-safer-home"], pagesIn(saved))).toBe("/docs/safety /hackathon/docs#safety 302\n/guides /hackathon/ 302\n/guides/a-safer-home /hackathon/ 302\n");
  });
  it("carries the bar back to today's site and stays out of search engines", () => {
    for (const f of readdirSync(saved).filter((x) => x.endsWith(".html"))) {
      const html = readFileSync(join(saved, f), "utf8");
      expect(html, f).toMatch(/<!--version-bar-->[\s\S]*<a href="\/"[^>]*>Back to Purna today<\/a>[\s\S]*<!--\/version-bar-->/);
      expect(html, f).toContain('<meta name="robots" content="noindex">');
      expect(html, f).not.toMatch(/(src|href)="\/(?!hackathon\/|")/);  // everything it loads comes from its own folder
    }
    expect(readFileSync(join(web, "public/_headers"), "utf8")).toMatch(/\/hackathon\/\*\n  X-Robots-Tag: noindex/);
  });
});
