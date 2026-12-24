// The picture of a flower goes to people who see nothing else of Purna: it has to say by itself that it's practice and not a test.
import { afterEach, describe, expect, it, vi } from "vitest";
import { flowerFrom } from "@/lib/flower";
import { foundWords, STRINGS } from "@/lib/i18n";
import { LANGS } from "@/lib/lang";
import { shareFlower } from "@/lib/share-flower";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** A canvas that draws nothing and keeps the words. */
function words(): string[] {
  const said: string[] = [], pen = new Proxy({} as Record<string, unknown>, { get: (t, k) => (k === "measureText" ? (w: string) => ({ width: w.length * 20 }) : k === "fillText" ? (w: string) => { said.push(w); } : t[k as string] ?? (() => {})), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(new Blob(["x"], { type: "image/png" })));
  vi.stubGlobal("Path2D", class {});
  return said;
}

describe("the picture of a flower", () => {
  it.each(LANGS.map((l) => l.code))("says that it's a round of practice and not a test, also when everything was found (%s)", async (lang) => {
    const said = words(), sent = vi.fn(async () => {}), t = STRINGS[lang];
    Object.assign(navigator, { canShare: () => true, share: sent });
    const all = foundWords({ leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6 }, lang);
    expect(await shareFlower(flowerFrom(6, 6, 6, 6), all, "a day", t.round.notTest, t.round.line("Ana"))).toBe("sent");
    expect(said.join(" ")).toContain(all);
    expect(said).toContain(t.round.notTest);
    expect(sent).toHaveBeenCalledWith(expect.objectContaining({ text: t.round.line("Ana") }));
  });
});
