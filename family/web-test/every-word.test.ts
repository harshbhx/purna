// /words lists every line Purna says, in English and in one other language. These hold the list whole and honest: nothing
// left out, nothing made of "undefined", and a sound only where there is one.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { everyWord } from "@/lib/every-word";
import { LANGS } from "@/lib/lang";
import { loadText } from "@/lib/site-text";
import { spokenLines } from "@/lib/spoken";
import { voiceUrl } from "@/lib/voice";

const OTHERS = LANGS.filter((l) => l.code !== "en").map((l) => l.code);

describe.each(OTHERS)("every word in %s", (l) => {
  it("has a line for each English one, said with an example where it needs a name or a number", async () => {
    const parts = everyWord(l, (await loadText(l)).text), all = parts.flatMap((p) => p.lines);
    expect(parts.map((p) => p.id)).toEqual(["play", "xr", "family", "along", "test", "site"]);
    expect(all.length).toBeGreaterThan(850);
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
    for (const x of all) for (const words of [x.en, x.own]) {
      expect(words, x.id).not.toBe("");
      expect(words, x.id).not.toMatch(/\b(?:undefined|null|NaN)\b|Invalid Date|\[object/);
    }
  });

  it("marks the lines that are said aloud, and each of those has its sound", async () => {
    const parts = everyWord(l, (await loadText(l)).text), aloud = parts.flatMap((p) => p.lines).filter((x) => x.aloud);
    for (const x of aloud) expect(existsSync(`web/public${voiceUrl(l, x.own)}`), x.own).toBe(true);
    // Every one of them is here but the counts of a side, which stand here as two examples.
    const here = new Set(aloud.map((x) => x.own)), missing = spokenLines(l).filter((w) => !here.has(w));
    expect(missing.every((w) => /\d/.test(w)), missing.join(" | ")).toBe(true);
  });
});
