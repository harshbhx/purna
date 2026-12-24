// What only shows when the pages are looked at together: a sign on the home page leads to its guide, a page for professionals doesn't end
// like one for a family, and a button that's named somewhere is really called that.
import { cleanup, render, screen, within } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BackToList } from "@/components/clinic/back-to-list";
import { NewPersonDialog } from "@/components/clinic/new-person";
import { SiteProvider } from "@/components/site/site";
import { en } from "@/lib/site-text";
import { About } from "@/pages/About";
import { Home } from "@/pages/Home";
import { Science } from "@/pages/Science";
import { Therapists } from "@/pages/Therapists";
import { setReducedMotion } from "./setup";

const guides = resolve(__dirname, "../web/src/content/guides"), slug = (h: string) => h.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim().replace(/ +/g, "-");
beforeEach(() => setReducedMotion(true));
afterEach(() => { cleanup(); localStorage.clear(); setReducedMotion(false); });

describe("the pages, together", () => {
  it("each sign on the home page leads to the part of a guide that's about it", () => {
    render(<SiteProvider><Home /></SiteProvider>);
    const signs = within(screen.getByRole("region", { name: en.signs.h })), said = Object.values(en.signs.list);
    expect(said).toHaveLength(6);
    for (const words of said) {
      const [, guide, part] = /^\/guides\/([a-z-]+)(?:#([a-z-]+))?$/.exec(signs.getByRole("link", { name: words }).getAttribute("href")!)!, file = resolve(guides, `${guide}.md`);
      expect(existsSync(file), guide).toBe(true);
      if (part) expect([...readFileSync(file, "utf8").matchAll(/^## (.+)$/gm)].map((m) => slug(m[1])), words).toContain(part);
    }
  });

  it("a page for professionals ends on its own words, not on the invitation to a family", () => {
    for (const Page of [Therapists, Science, About]) {
      render(<SiteProvider><Page /></SiteProvider>);
      expect(screen.queryByText(en.close.h), Page.name).toBeNull();
      cleanup();
    }
  });

  it("no font is written into the CSS, where the site's own rules would refuse it", () => {
    const here = (f: string) => readFileSync(resolve(__dirname, "..", f), "utf8");
    expect(here("web/public/_headers")).toMatch(/font-src 'self';/);
    expect(here("vite.config.ts")).toContain('assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined)');
    expect(here("web/src/components/pilot/letters-gu.css")).toContain('#papers [lang="gu"]');                  // and it's the papers' own names that use it
  });

  it("the questions before somebody's first round name the button that comes after it", () => {
    render(<BackToList name="Ramesh" onNobody={() => {}} />);
    const button = screen.getByRole("link").textContent!;
    cleanup();
    render(<NewPersonDialog open onClose={() => {}} />);
    expect(screen.getByRole("dialog").textContent).toContain(`press ${button}:`);
    expect(readFileSync(resolve(__dirname, "../web/src/content/docs/therapists.md"), "utf8")).toContain(`Press **${button}**`);
  });
});
