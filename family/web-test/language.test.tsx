// The public pages speak five languages: the welcome chooser for other-language browsers, the landing page in the
// saved language.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/App";
import { browserLang, chosenLang } from "@/lib/i18n";
import { LANDING } from "@/lib/landing-text";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = demoJson as unknown as SessionJson[];

describe("Languages on the public pages", () => {
  beforeEach(() => { localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { localStorage.clear(); setReducedMotion(false); document.documentElement.lang = "en"; vi.restoreAllMocks(); });

  it("reads the browser's languages", () => {
    expect(browserLang(["en-GB", "hi"])).toBeNull();
    expect(browserLang(["hi-IN", "en"])).toBe("hi");
    expect(browserLang(["pt-BR"])).toBe("pt");
    expect(browserLang(["de-DE", "fr"])).toBe("fr");
    expect(browserLang(["de-DE"])).toBe("other");
    expect(chosenLang()).toBeNull();
  });

  it("every language has every landing string", () => {
    const shape = (o: unknown): string => JSON.stringify(o, (_k, v) => (typeof v === "function" ? "fn" : Array.isArray(v) ? v.length : typeof v === "string" ? "s" : v));
    for (const l of ["es", "fr", "pt", "hi"] as const) expect(shape(LANDING[l])).toBe(shape(LANDING.en));
  });

  it("greets a Spanish browser with the chooser, and switches the landing page", async () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["es-ES", "en"]);
    render(<App demo={demo} />);
    expect(await screen.findByRole("heading", { name: "Elige tu idioma" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Español" }));
    expect(await screen.findByRole("heading", { level: 2, name: LANDING.es.tryH })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("es");
    expect(document.documentElement.lang).toBe("es");
  });

  it("leaves an English browser alone, with the Languages button to change", async () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-US"]);
    render(<App demo={demo} />);
    expect(screen.queryByRole("heading", { name: "Choose your language" })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Languages" })[0]);
    fireEvent.click(await screen.findByRole("button", { name: "हिन्दी" }));
    expect(await screen.findByRole("heading", { level: 2, name: LANDING.hi.tryH })).toBeTruthy();
  });

});
