// The one line about Purna. What would hurt: three pages that say three different things, a line too long to say in a breath, or
// one that promises something nobody knows yet.
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { ONE_LINE } from "@/lib/one-line";
import { About } from "@/pages/About";
import { Partners } from "@/pages/Partners";

const readme = readFileSync(join(process.cwd(), "../README.md"), "utf8");

describe("What Purna is, in one line", () => {
  it("is the first thing that README.md, About and Partners say", () => {
    expect(readme.split(/^> \[!/m)[0].match(/^\*\*(.+)\*\*$/m)![1]).toBe(ONE_LINE);
    for (const page of [<About key="a" />, <Partners key="p" />]) {
      render(<SiteProvider>{page}</SiteProvider>);
      const first = screen.getByRole("heading", { level: 1 }).closest("section")!.querySelector("p:not([aria-hidden])")!;
      expect(first.textContent!.startsWith(ONE_LINE), first.textContent!).toBe(true);
      cleanup();
    }
  });

  it("can be said in about ten seconds, at 130 words a minute", () => {
    expect((ONE_LINE.match(/[\w’'-]+/g)!.length * 60) / 130).toBeLessThan(10.5);
  });

  it("promises nothing: not that it helps, and not that a few minutes a day are enough", () => {
    expect(ONE_LINE).not.toMatch(/\b(helps?|improves?|reduces?|proven|treats?|therapy|rehab|patients?|games?)\b/i);
    for (const page of [<About key="a" />, <Partners key="p" />]) {
      render(<SiteProvider>{page}</SiteProvider>);
      expect(document.getElementById("main")!.textContent).not.toMatch(/few minutes a day/i);
      cleanup();
    }
    expect(readme).not.toMatch(/few minutes a day/i);
  });
});
