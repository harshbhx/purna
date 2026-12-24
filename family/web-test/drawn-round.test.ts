// @vitest-environment node
// A round's first screen as it's written into the file of /play. It's drawn while the site is built, where there's no window and no
// document, so this runs without them too: whatever the page asks a browser for before it's on the screen has to be lent to it
// (drawRound in web/src/prerender.tsx).
import { expect, it } from "vitest";
import { drawRound } from "@/prerender";

it("has the round's first screen, as somebody sees it who is new here, and leaves nothing behind", () => {
  const html = drawRound(), text = (id: string) => new RegExp(`<button[^>]* id="${id}"[^>]*>(.*?)</button>`).exec(html)?.[1];
  expect(/<h1[^>]*>(.*?)<\/h1>/.exec(html)?.[1]).toBe("Find the whole lamps.");
  expect(text("play-start")).toBe("Start");
  // The photograph of the live table, in the three shapes a screen can have, and not the still for devices that can't draw one.
  expect([...html.matchAll(/show-lamps-(\w+)\.avif/g)].map((m) => m[1])).toEqual(["tall", "mid", "wide"]);
  expect(html).not.toMatch(/\/media\/table\/lamps\.|role="dialog"|<canvas/);
  for (const k of ["window", "document", "location"]) expect(k in globalThis, k).toBe(false);
});
