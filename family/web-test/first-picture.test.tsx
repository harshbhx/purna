// The first picture of the table (components/purna/table/first-picture.tsx): there for every thing on every shape of screen,
// small enough to beat the live table to it, and chosen at the same limits as what stands on the live one.
import { render } from "@testing-library/react";
import { existsSync, readFileSync, statSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FirstPicture } from "@/components/purna/table/first-picture";
import { shapeNow, SHOW, SHOW_LIT } from "@/lib/show-table";
import { THEMES } from "../../Assets/Scripts/Core/PurnaTypes";

const screen = (w: number, h: number) => { vi.stubGlobal("innerWidth", w); vi.stubGlobal("innerHeight", h); return shapeNow(); };

describe("the first picture of the table", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("is there for all five things and every shape, and is small", () => {
    for (const theme of THEMES) for (const shape of Object.keys(SHOW)) {
      const file = `web/public/media/table/show-${theme}-${shape}.avif`;
      expect(existsSync(file), `npm run posters: ${file}`).toBe(true);
      expect(statSync(file).size, file).toBeLessThan(30_000);
    }
  });
  it("changes shape where the live table does", () => {
    const { container } = render(<FirstPicture theme="cups" />);
    const limits = [...container.querySelectorAll("source")].map((s) => [s.getAttribute("media"), s.getAttribute("srcset")]);
    expect(limits).toEqual([["(max-aspect-ratio: 5/8)", "/media/table/show-cups-tall.avif"], ["(max-aspect-ratio: 1/1)", "/media/table/show-cups-mid.avif"]]);
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/media/table/show-cups-wide.avif");
    expect([screen(390, 844), screen(500, 800), screen(744, 1059), screen(820, 1180), screen(900, 900), screen(1024, 690), screen(1920, 1080)]).toEqual(["tall", "tall", "mid", "mid", "mid", "wide", "wide"]);
  });
  it("shows lamps lit and waiting, and a broken one wherever there's room", () => {
    for (const items of [SHOW.wide, SHOW.mid]) {
      expect(items.filter((i) => SHOW_LIT.has(i.id)).length).toBeGreaterThan(2);
      expect(items.filter((i) => i.kind === "chipped")).toHaveLength(1);
      expect(items.some((i) => i.kind === "whole" && !SHOW_LIT.has(i.id))).toBe(true);
    }
    // A phone has room for three: two found, and one like the ones to look for.
    expect(SHOW.tall.map((i) => [i.kind, SHOW_LIT.has(i.id)].join())).toEqual(["whole,true", "whole,false", "whole,true"]);
  });
  it("isn't kept for a round without the internet, where the live table is already on the device", () => {
    expect(readFileSync("scripts/offline.ts", "utf8")).toContain('!f.startsWith("show-")');
  });
});
