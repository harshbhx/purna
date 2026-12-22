// /xr's page around the headset round: what it offers for what the browser can open, in every language, and what it says
// when the headset won't open. The round itself runs in an emulated headset in e2e/xr.spec.ts.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import type { XrTableOptions } from "@/components/purna/xr-table";
import { LANGS, type Lang } from "@/lib/lang";
import { loadText } from "@/lib/site-text";
import { xrSupport } from "@/lib/xr-support";
import { XR } from "@/lib/xr-text";
import { Xr } from "@/pages/Xr";

// The headset view itself needs a GPU: here it's a stand-in that says what it was given, and can play a round.
const table = vi.hoisted(() => ({ given: null as null | XrTableOptions, fail: null as null | string }));
vi.mock("@/components/purna/xr-table", () => ({
  startXrTable: (o: XrTableOptions) => {
    if (table.fail) return Promise.reject(new Error(table.fail));
    table.given = o;
    return Promise.resolve({ end: () => o.onEnd({ played: false, t: 0 }) });
  },
}));

function fakeXr(modes: string[]) {
  Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: (m: string) => Promise.resolve(modes.includes(m)) } });
}
async function open(lang: Lang = "en") {
  const text = (await loadText(lang)).text;
  render(<SiteProvider first={{ lang, text }}><Xr /></SiteProvider>);
}
const start = () => screen.findByRole("button", { name: "Start in the headset" });

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); table.given = null; table.fail = null; });
afterEach(() => { delete (navigator as { xr?: unknown }).xr; });

describe("xrSupport", () => {
  it("is nothing without WebXR, and follows isSessionSupported with it", async () => {
    expect(await xrSupport()).toEqual({ ar: false, vr: false });
    fakeXr(["immersive-vr"]);
    expect(await xrSupport()).toEqual({ ar: false, vr: true });
    Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: () => Promise.reject(new Error("blocked")) } });
    expect(await xrSupport()).toEqual({ ar: false, vr: false });
  });
});

describe("the /xr page", () => {
  it("without a headset, says where to open it and offers the round on this screen", async () => {
    await open();
    expect(await screen.findByRole("heading", { level: 1, name: "Purna for headsets" })).toBeTruthy();
    expect(screen.getByText(/Open this page in your headset’s own browser: purna\.byharsh\.cv\/xr/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Play on this screen" }).getAttribute("href")).toBe("/play");
    expect(screen.getByRole("link", { name: "Which headsets, and when?" }).getAttribute("href")).toBe("/devices");
    expect(screen.queryByRole("button", { name: "Start in the headset" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
    expect(document.getElementById("xr-honest")!.textContent).toContain("hasn’t been tried on a real one yet");
  });

  it("starts in your own room, and offers a virtual one when both work", async () => {
    fakeXr(["immersive-ar", "immersive-vr"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const own = (await screen.findByRole("radio", { name: "Your own room" })) as HTMLInputElement;
    expect(own.checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "A virtual room" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(await start());
    await waitFor(() => expect(table.given?.mode).toBe("immersive-vr"));
  });

  it("goes straight to the virtual room on a headset without passthrough, with nothing to choose", async () => {
    fakeXr(["immersive-vr"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    await screen.findByRole("radio", { name: "Lamps" });
    expect(screen.queryByRole("radio", { name: "Your own room" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(await start());
    await waitFor(() => expect(table.given?.mode).toBe("immersive-vr"));
  });

  it("offers only the settings a headset can use", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByText(/hold still for 1.5 seconds instead of pinching/)).toBeTruthy();
    for (const id of ["check-start", "opt-practice", "opt-bisect"]) expect(document.getElementById(id), id).toBeNull();
    expect(within(sheet).queryByText(/feel what it's like/)).toBeNull();
    expect(sheet.textContent).not.toContain("six bells");
  });

  it("gives the headset the person's settings and the words for them", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Apples" }));
    fireEvent.click(screen.getByRole("radio", { name: "Right" }));
    fireEvent.click(document.getElementById("opt-dwell")!);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(await start());
    await waitFor(() => expect(table.given).toBeTruthy());
    const o = table.given!;
    expect(o).toMatchObject({ theme: "apples", side: "R", dwell: true });
    expect(o.words).toMatchObject({ find: XR.en.findOther, how: XR.en.holdOther, end: "Finish" });
    expect(o.engine.settings).toMatchObject({ side: "R", theme: "apples", input: "dwell", drift: false, far: false, bisect: false });
  });

  it("while it runs, the page says what the headset says, and a headset closed too early says so", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    fireEvent.click(await start());
    await waitFor(() => expect(document.getElementById("xr-live")!.hidden).toBe(false));
    act(() => table.given!.onStatus({ stage: "playing", lit: 2, whole: 8, caption: "Light every whole lamp", detail: "Pinch the whole ones." }));
    expect(document.getElementById("xr-caption")!.textContent).toBe("Light every whole lamp");
    expect(document.getElementById("xr-count")!.textContent).toBe("2 of 8 found");
    fireEvent.click(document.getElementById("xr-end")!);
    await waitFor(() => expect(document.getElementById("xr-note")!.textContent).toContain("closed before the table was set"));
    expect(await start()).toBeTruthy();
  });

  it("explains a headset that won't open, and stays ready to try again", async () => {
    fakeXr(["immersive-ar"]);
    table.fail = "no headset";
    await open();
    fireEvent.click(await start());
    await waitFor(() => expect(document.getElementById("xr-note")?.textContent).toContain("no headset"));
    expect(await start()).toBeTruthy();
  });

  it("after a round: how it felt, then the search, Save and the numbers, kept as a round from a headset", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    fireEvent.click(await start());
    await waitFor(() => expect(table.given).toBeTruthy());
    const { engine: e, onStatus, onEnd } = table.given!;
    act(() => {
      e.start(0);
      onStatus({ stage: "playing", lit: 0, whole: 8, caption: "", detail: "" });
      e.pinch(2, e.items("near").find((i) => i.kind === "whole")!.id, 0);
      e.finish(5);
      onEnd({ played: true, t: 5 });
    });
    expect(await screen.findByRole("heading", { name: "How did that feel?" })).toBe(document.activeElement);
    fireEvent.click(document.getElementById("comfort-fine")!);
    await waitFor(() => expect(document.getElementById("result-h")).toBe(document.activeElement));
    expect(document.getElementById("save-h")).toBeTruthy();
    const [kept] = JSON.parse(sessionStorage.getItem("purna.played")!) as { lensVersion: string; comfort: string }[];
    expect(kept.lensVersion).toMatch(/-webxr$/);
    expect(kept.comfort).toBe("fine");
  });

  it("speaks every language, on the page and in the headset", async () => {
    const keys = Object.keys(XR.en) as (keyof typeof XR.en)[];
    const said = (l: Lang, k: (typeof keys)[number]) => { const v = XR[l][k]; return typeof v === "function" ? v(2, 8) : v; };
    for (const { code } of LANGS) for (const k of keys) {
      expect(said(code, k), `${code}.${k}`).toBeTruthy();
      if (code !== "en") expect(said(code, k), `${code}.${k}`).not.toBe(said("en", k));
      if (code === "hi") expect(said(code, k), `${code}.${k}`).toMatch(/[\u0900-\u097f]/);
    }
    fakeXr(["immersive-ar"]);
    await open("fr");
    expect(await screen.findByRole("button", { name: "Commencer dans le casque" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Commencer dans le casque" }));
    await waitFor(() => expect(table.given?.words.set).toBe("Où poser la table ?"));
    expect(table.given!.words.bell("L")).toContain("gauche");
  });
});
