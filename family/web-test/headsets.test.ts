// What the Devices page and the help page say was played in a simulator has to be what was played: web/src/data/headsets.json,
// which `npm run headsets` writes from its own runs.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import played from "@/data/headsets.json";
import { DEVICES } from "../e2e/headsets/devices";
import type { Headsets } from "../e2e/headsets/result";

const { headsets, date, commit, how } = played as Headsets, ids = headsets.map((h) => h.id);
/** The help page's name for each, where it isn't the device's own. */
const HELP: Record<string, string[]> = {
  "Meta Quest 3 and 3S": ["quest-3", "quest-3s"], "Meta Quest 2 and Pro": ["quest-2", "quest-pro"], "Samsung Galaxy XR": ["galaxy-xr"], "Snap SPECS and Spectacles": ["specs", "spectacles"], "Headsets on a PC": ["pc-headset"],
  "Pico 4 Ultra": ["pico-4-ultra"], "An Android phone": ["android-phone"], "An Android phone in a cardboard viewer": ["cardboard"], "Apple Vision Pro": ["vision-pro"], "XREAL Aura": ["xreal-aura"], "Magic Leap 2": ["magic-leap-2"], "Steam Frame": ["steam-frame"],
};

// Until a run has written it, the file says nothing yet and there's nothing to hold it to.
describe.runIf(commit)("the headsets that were played in a simulator", () => {
  it("are ones the tests pretend to have, in their order, each once", () => {
    expect(ids).toEqual(DEVICES.map((d) => d.id).filter((id) => ids.includes(id)));
    expect(how).toMatch(/^Simulated/);
  });
  it("each had whole rounds on it, on a day and a version that can be looked up", () => {
    for (const h of headsets) {
      expect(h.rounds, h.name).toBeGreaterThan(0);
      expect(h.presses.length, h.name).toBeGreaterThan(0);
      expect(h.passed, h.name).toBeLessThanOrEqual(h.steps);
      expect(h.date, h.name).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(h.commit, h.name).toMatch(/^[0-9a-f]{7,}$/);
      expect(h.date >= date, "the day on the page is the oldest one").toBe(true);
    }
    expect(headsets.map((h) => h.commit)).toContain(commit);
  });
  it("are all the ones the help page says so of", () => {
    const table = readFileSync("web/src/content/docs/headsets.md", "utf8").split("## Device by device")[1].split("\n##")[0];
    const named = [...table.matchAll(/^\| \*\*([^*]+)\*\*/gm)].map((m) => m[1]).filter((n) => !/iPhone/.test(n));
    expect(named.length).toBeGreaterThan(8);
    for (const name of named) for (const id of HELP[name] ?? [`the tests have no device for "${name}"`]) expect(ids, name).toContain(id);
  });
});
