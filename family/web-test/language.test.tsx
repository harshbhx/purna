// The public pages speak five languages: the browser's own when Purna has it, and the visitor's choice above that.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { browserLang, chosenLang, getLang, LANGS } from "@/lib/lang";
import { en, loadText, type SiteText } from "@/lib/site-text";
import { Home } from "@/pages/Home";
import { setReducedMotion } from "./setup";

const show = () => render(<SiteProvider><Home /></SiteProvider>);

describe("Languages on the public pages", () => {
  beforeEach(() => { localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { localStorage.clear(); setReducedMotion(false); document.documentElement.lang = "en"; vi.restoreAllMocks(); });

  it("reads the browser's languages, and the visitor's choice wins", () => {
    expect(browserLang(["en-GB", "hi"])).toBeNull();
    expect(browserLang(["hi-IN", "en"])).toBe("hi");
    expect(browserLang(["pt-BR"])).toBe("pt");
    expect(browserLang(["de-DE", "fr"])).toBe("fr");
    expect(browserLang(["de-DE"])).toBe("other");
    expect(chosenLang()).toBeNull();
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-CA", "en"]);
    expect(getLang()).toBe("fr");
    localStorage.setItem("purna.lang", "en");
    expect(getLang()).toBe("en");
  });

  it("every language says everything English says, and none of it is left in English", async () => {
    const shape = (o: unknown): string => JSON.stringify(o, (_k, v) => (typeof v === "function" ? "fn" : typeof v === "string" ? "s" : v));
    const SAME = new Set(["Purna", "Menu", "Snap SPECS", "Samsung Galaxy\u00a0XR", "Meta VR Glasses", "Tablet", "Code"]);
    const flat = (o: unknown): string[] => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(flat) : []);
    const words = new Set(flat(en));
    for (const { code } of LANGS) {
      const { lang, text } = await loadText(code);
      expect(lang).toBe(code);
      expect(shape(text)).toBe(shape(en));
      if (code !== "en") expect(flat(text).filter((x) => words.has(x) && !SAME.has(x)), code).toEqual([]);
    }
  });

  it("keeps the promises that matter in every language: not a medical device, call for help, nobody named as endorsing", async () => {
    const must: Record<string, (t: SiteText) => RegExp> = {
      es: () => /no un producto sanitario/, fr: () => /pas un dispositif médical/, pt: () => /não um dispositivo médico/, hi: () => /मेडिकल डिवाइस नहीं/,
    };
    for (const [l, re] of Object.entries(must)) {
      const { text } = await loadText(l as "es");
      expect(text.hero.honest).toMatch(re(text));
      expect(text.footer.line).toMatch(re(text));
      expect(text.footer.emergency.length).toBeGreaterThan(30);
      expect(text.people.body({ emails: 200, countries: 26, repliers: 29, changes: 18 })).toMatch(/200[\s\S]*26|26[\s\S]*200/);
    }
  });

  it("greets a Spanish browser in Spanish, with nothing to dismiss", async () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["es-ES", "en"]);
    show();
    expect(await screen.findByRole("heading", { level: 1, name: "Mira a la izquierda." })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.lang).toBe("es");
    expect(chosenLang()).toBeNull();                       // following the browser isn't a choice
  });

  it("switches from the footer, and remembers it", async () => {
    show();
    const pick = within(screen.getByRole("contentinfo")).getByRole("combobox", { name: "Language" });
    expect(within(pick).getAllByRole("option").map((o) => o.textContent)).toEqual(LANGS.map((l) => l.name));
    fireEvent.change(pick, { target: { value: "hi" } });
    expect(await screen.findByRole("heading", { level: 1, name: "बाईं ओर देखिए।" })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("hi");
    await waitFor(() => expect(document.documentElement.lang).toBe("hi"));
  });
});
