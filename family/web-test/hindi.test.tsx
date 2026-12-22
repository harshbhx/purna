// Hindi on the family's screens: the toggle, what it changes, what it keeps, and the sentences built from numbers.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { foundWords, measuresIn, presetName, STRINGS } from "@/lib/i18n";
import type { SessionJson } from "@/lib/types";
import { Doctor } from "@/pages/Doctor";
import { Family } from "@/pages/Family";
import clinicJson from "../web/public/demo/clinic.json";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";
import { vi } from "vitest";

const demo = demoJson as unknown as SessionJson[];
/** The example family, opened from its link. */
const openExample = () => { history.replaceState(null, "", "/family#example"); return render(<SiteProvider><Family /></SiteProvider>); };

describe("Hindi sentences", () => {
  it("say what was found in one sentence, in Hindi's own word order", () => {
    const n = demo[0].near;
    expect(foundWords(n, "en")).toBe(`Found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`);
    expect(foundWords(n, "hi")).toBe(`बाईं ओर ${n.leftTotal} में से ${n.leftHits} और दाईं ओर ${n.rightTotal} में से ${n.rightHits} मिले।`);
    expect(foundWords({ leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6 }, "hi")).toBe("दोनों तरफ़ सारे मिले।");
  });

  it("has every English string in Hindi too, and names the levels", () => {
    const missing = Object.keys(STRINGS.en).filter((k) => !(k in STRINGS.hi));
    expect(missing).toEqual([]);
    expect(presetName("standard", "hi")).toBe("सामान्य");
    expect(presetName("hard", "en")).toBe("Hard");
    const m = measuresIn({ ...demo[0], bisection: undefined, comfort: undefined }, "hi");
    expect(m.map((x) => x.label)).toEqual(["बायाँ बनाम दायाँ", "छुए गए टूटे हुए", "खोजने का क्रम", "देखने के लिए मुड़े"]);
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
    expect(foundWords(s.near, "es")).toBe(`Encontró ${s.near.leftHits} de ${s.near.leftTotal} a la izquierda y ${s.near.rightHits} de ${s.near.rightTotal} a la derecha.`);
    const right = { ...s, settings: { ...s.settings, side: "R" as const }, head: { ...s.head, maxRightDeg: 31 } };
    expect(measuresIn(right, "es").find((x) => x.label === "Giró para mirar")!.value).toBe("Hasta 31° a la derecha");
    expect(presetName("easy", "es")).toBe("Fácil");
    expect(measuresIn({ ...s, bisection: undefined, comfort: undefined }, "es").map((x) => x.label)).toEqual(["Izquierda frente a derecha", "Rotos tocados", "Orden de búsqueda", "Giró para mirar"]);
    expect(measuresIn({ ...s, bisection: { lines: [], meanDevPct: 18.2 } }, "es").find((x) => x.label === "Mitad de las líneas")!.value).toBe("18% a la derecha");
  });

  it("the dashboard switches to Spanish and marks the page", async () => {
    openExample();
    await screen.findByRole("heading", { name: "Papa’s practice" });
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), { target: { value: "es" } });
    expect(await screen.findByRole("heading", { name: "Práctica de Papa" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("es");
    expect(localStorage.getItem("purna.lang")).toBe("es");
    expect(screen.getByText("Última ronda")).toBeTruthy();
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
    expect(foundWords(s.near, "fr")).toContain(`${s.near.leftHits} sur ${s.near.leftTotal} trouvés à gauche`);
    expect(foundWords(s.near, "pt")).toContain(`Encontrou ${s.near.leftHits} de ${s.near.leftTotal} à esquerda`);
    expect(presetName("hard", "fr")).toBe("Difficile");
    expect(presetName("easy", "pt")).toBe("Fácil");
    expect(measuresIn({ ...s, comfort: "tired" }, "fr").pop()).toEqual({ label: "Ressenti", value: "Fatigué" });
    expect(measuresIn({ ...s, rest: { pauses: 2, pausedS: 41.6 } }, "pt").find((x) => x.label === "Pausas")!.value).toBe("2 pausas, 42 s");
  });

  it("the dashboard switches to French, then Portuguese, and marks the page", async () => {
    openExample();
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
    openExample();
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
    expect(screen.getByText("सबसे नया राउंड")).toBeTruthy();
    expect(screen.getByText("पिछले राउंड")).toBeTruthy();
    expect(document.querySelector("#latest .line")!.textContent).toMatch(/बाईं ओर \d+ में से \d+|दोनों तरफ़ सारे मिले/);
    fireEvent.change(screen.getByRole("combobox", { name: "भाषा" }), { target: { value: "en" } });
    expect(await screen.findByRole("heading", { name: "Papa’s practice" })).toBeTruthy();
    expect(localStorage.getItem("purna.lang")).toBe("en");
  });

  it("opens a session in Hindi: title, summary, replay legend, measures", async () => {
    localStorage.setItem("purna.lang", "hi");
    openExample();
    await screen.findByRole("heading", { name: "Papa का अभ्यास" });
    fireEvent.click(document.querySelector("#earlier .session-card")!);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/^बाईं ओर \d+ में से/)).toBeTruthy();
    expect(within(dialog).getByText("यह रेखा खोज है, क्रम से। घेरे वे हैं जो छूट गए।")).toBeTruthy();
    expect(within(dialog).getByText("बायाँ बनाम दायाँ")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: /फिर से चलाएँ/ })).toBeTruthy();
    expect(within(dialog).getByRole("img", { name: /^ऊपर से दिखती मेज़/ })).toBeTruthy();
    expect(within(dialog).getByText("← बायाँ")).toBeTruthy();
  });

  it("keeps the therapist view in English even when the family chose Hindi", async () => {
    localStorage.setItem("purna.lang", "hi");
    history.replaceState(null, "", "/doctor#demo/papa");
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(clinicJson), { status: 200 }));
    render(<Doctor />);
    expect(await screen.findByRole("heading", { level: 1, name: /^Papa/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "What the rounds show" })).toBeTruthy();
    expect(document.getElementById("view")!.textContent).not.toMatch(/[\u0900-\u097F]/);
  });
});
