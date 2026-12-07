// Hindi on the family's screens: the toggle, what it changes, what it keeps, and the sentences built from numbers.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "@/App";
import { measuresIn, numbersOf, presetName, STRINGS, summaryOf } from "@/lib/i18n";
import { LANDING } from "@/lib/landing-text";
import type { SessionJson } from "@/lib/types";
import { Doctor } from "@/pages/Doctor";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";
import { vi } from "vitest";

const demo = demoJson as unknown as SessionJson[];

describe("Hindi sentences", () => {
  it("builds the summary from the same numbers as Core's English sentence", () => {
    const s = demo[0];
    const n = numbersOf(s);
    expect(summaryOf(n, "en")).toBe(s.summary);
    const hi = summaryOf(n, "hi");
    expect(hi).toContain(`बाईं ओर ${s.near.leftTotal} में से ${s.near.leftHits}`);
    expect(hi).toContain(`दाईं ओर ${s.near.rightTotal} में से ${s.near.rightHits}`);
    expect(hi).toContain(`${Math.round(s.head.maxLeftDeg)}° तक मुड़े`);
    expect(summaryOf({ ...n, hints: 0 }, "hi")).toContain("कोई संकेत नहीं।");
    expect(summaryOf({ ...n, hints: 3 }, "hi")).toContain("3 संकेत।");
  });

  it("has every English string in Hindi too, and names the levels", () => {
    const missing = Object.keys(STRINGS.en).filter((k) => !(k in STRINGS.hi));
    expect(missing).toEqual([]);
    expect(presetName("standard", "hi")).toBe("सामान्य");
    expect(presetName("hard", "en")).toBe("Hard");
    const m = measuresIn({ ...demo[0], bisection: undefined, comfort: undefined }, "hi");
    expect(m.map((x) => x.label)).toEqual(["बायाँ बनाम दायाँ", "टूटे दीये", "खोजने का क्रम", "सिर का घुमाव"]);
    expect(measuresIn({ ...demo[0], comfort: "dizzy" }, "hi").pop()).toEqual({ label: "कैसा लगा", value: "चक्कर आया" });
  });
});

describe("Spanish", () => {
  beforeEach(() => { localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { setReducedMotion(false); localStorage.clear(); document.documentElement.lang = "en"; });

  it("has every English string, builds sentences from the numbers, and names levels", () => {
    const missing = Object.keys(STRINGS.en).filter((k) => !(k in STRINGS.es));
    expect(missing).toEqual([]);
    const s = demo[0];
    const es = summaryOf(numbersOf(s), "es");
    expect(es).toContain(`Encontró ${s.near.leftHits} de ${s.near.leftTotal} a la izquierda`);
    expect(es).toContain(`a la izquierda.`);
    expect(summaryOf({ ...numbersOf(s), side: "R", maxRightDeg: 31 }, "es")).toContain("Giró hasta 31° a la derecha.");
    expect(presetName("easy", "es")).toBe("Fácil");
    expect(measuresIn({ ...s, bisection: undefined, comfort: undefined }, "es").map((x) => x.label)).toEqual(["Izquierda frente a derecha", "Defectuosos", "Orden de búsqueda", "Giro de la cabeza"]);
    expect(measuresIn({ ...s, bisection: { lines: [], meanDevPct: 18.2 } }, "es").find((x) => x.label === "Mitad de las líneas")!.value).toBe("18% a la derecha");
  });

  it("the dashboard switches to Spanish and marks the page", async () => {
    render(<App demo={demo} />);
    fireEvent.click(screen.getAllByRole("button", { name: "See an example" })[0]);
    await screen.findByRole("heading", { name: "Papa’s practice" });
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "es" } });
    expect(await screen.findByRole("heading", { name: "Práctica de Papa" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("es");
    expect(localStorage.getItem("purna.lang")).toBe("es");
    expect(screen.getByText("Última sesión")).toBeTruthy();
  });
});

describe("French and Portuguese", () => {
  beforeEach(() => { localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { setReducedMotion(false); localStorage.clear(); document.documentElement.lang = "en"; });

  it("have every English string and their own sentences, levels and extras", () => {
    for (const l of ["fr", "pt"] as const) {
      expect(Object.keys(STRINGS.en).filter((k) => !(k in STRINGS[l]))).toEqual([]);
    }
    const s = demo[0];
    expect(summaryOf(numbersOf(s), "fr")).toContain(`${s.near.leftHits} sur ${s.near.leftTotal} trouvés à gauche`);
    expect(summaryOf(numbersOf(s), "pt")).toContain(`Encontrou ${s.near.leftHits} de ${s.near.leftTotal} à esquerda`);
    expect(presetName("hard", "fr")).toBe("Difficile");
    expect(presetName("easy", "pt")).toBe("Fácil");
    expect(measuresIn({ ...s, comfort: "tired" }, "fr").pop()).toEqual({ label: "Ressenti", value: "Fatigué" });
    expect(measuresIn({ ...s, rest: { pauses: 2, pausedS: 41.6 } }, "pt").find((x) => x.label === "Pausas")!.value).toBe("2 pausas, 42 s");
  });

  it("the dashboard switches to French, then Portuguese, and marks the page", async () => {
    render(<App demo={demo} />);
    fireEvent.click(screen.getAllByRole("button", { name: "See an example" })[0]);
    await screen.findByRole("heading", { name: "Papa’s practice" });
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "fr" } });
    expect(await screen.findByRole("heading", { name: "Entraînement de Papa" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("fr");
    fireEvent.change(screen.getByRole("combobox", { name: "Langue" }), { target: { value: "pt" } });
    expect(await screen.findByRole("heading", { name: "Prática de Papa" })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("pt");
  });
});

describe("The dashboard in Hindi", () => {
  beforeEach(() => { localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
  afterEach(() => { setReducedMotion(false); localStorage.clear(); document.documentElement.lang = "en"; vi.unstubAllGlobals(); });

  async function example() {
    render(<App demo={demo} />);
    fireEvent.click(screen.getAllByRole("button", { name: "See an example" })[0]);
    return await screen.findByRole("heading", { name: "Papa’s practice" });
  }

  it("switches from the language menu, remembers the choice, and marks the page as Hindi", async () => {
    await example();
    const menu = screen.getByRole("combobox", { name: "Language" });
    expect(menu.textContent).toContain("हिन्दी");
    expect(menu.textContent).toContain("Español");
    fireEvent.change(menu, { target: { value: "hi" } });
    expect(await screen.findByRole("heading", { name: "Papa का अभ्यास" })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("hi");
    expect(document.documentElement.lang).toBe("hi");
    expect(screen.getByText("सबसे नया सत्र")).toBeTruthy();
    expect(screen.getByText("पिछले सत्र")).toBeTruthy();
    const latest = document.querySelector("#latest .session-card")!;
    expect(latest.textContent).toMatch(/बाईं ओर \d+ में से \d+/);
    fireEvent.change(screen.getByRole("combobox", { name: "भाषा" }), { target: { value: "en" } });
    expect(await screen.findByRole("heading", { name: "Papa’s practice" })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("en");
  });

  it("opens a session in Hindi: title, summary, replay legend, measures", async () => {
    localStorage.setItem("purna.lang", "hi");
    render(<App demo={demo} />);
    // The landing page is in Hindi too now, so its button is.
    expect(document.documentElement.lang).toBe("hi");
    fireEvent.click(screen.getAllByRole("button", { name: LANDING.hi.nav.example })[0]);
    await screen.findByRole("heading", { name: "Papa का अभ्यास" });
    fireEvent.click(document.querySelector("#latest .session-card")!);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/^बाईं ओर \d+ में से/)).toBeTruthy();
    expect(within(dialog).getByText("अंक: मिलने का क्रम। धारीदार घेरा: छूटा हुआ।")).toBeTruthy();
    expect(within(dialog).getByText("बायाँ बनाम दायाँ")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: /फिर से चलाएँ/ })).toBeTruthy();
    expect(within(dialog).getByRole("img", { name: /^ऊपर से दिखती मेज़/ })).toBeTruthy();
    expect(within(dialog).getByText("← बायाँ")).toBeTruthy();
  });

  it("keeps the therapist view in English even when the family chose Hindi", async () => {
    localStorage.setItem("purna.lang", "hi");
    history.replaceState(null, "", "/doctor#demo");
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(demoJson), { status: 200 }));
    render(<Doctor />);
    expect(await screen.findByRole("heading", { name: "Papa: Purna practice" })).toBeTruthy();
    expect(screen.getByText("Where the time went")).toBeTruthy();
  });
});
