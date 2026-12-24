// /xr on a slow line: the page can be read, and what runs in the headset is still on its way. A file of its own, because in a test
// a module arrives only once.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { loadText } from "@/lib/site-text";
import { Xr } from "@/pages/Xr";

const line = vi.hoisted(() => { let arrive!: () => void; const there = new Promise<void>((done) => { arrive = done; }); return { there, arrive, asked: 0 }; });
vi.mock("@/components/purna/xr", async () => {
  await line.there;
  return { fetchModels: () => Promise.resolve(), startXr: () => { line.asked++; return Promise.resolve({ end: () => {}, press: () => {}, held: false }); } };
});
vi.mock("@/components/purna/table/search-on-table", async (actual) => ({ ...(await actual<typeof import("@/components/purna/table/search-on-table")>()), canDraw: () => false }));
afterEach(() => { delete (navigator as { xr?: unknown }).xr; });

// A browser opens a headset only within some seconds of a press. Pressed eleven seconds too early, Start came to nothing, and the
// page then said to check that it's open in the headset's own browser.
it("Start can't be pressed before what runs in the headset has arrived", async () => {
  Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: (m: string) => Promise.resolve(m === "immersive-ar") } });
  render(<SiteProvider first={{ lang: "en", text: (await loadText("en")).text }}><Xr /></SiteProvider>);
  const early = await screen.findByRole("button", { name: "Getting the table ready…" }) as HTMLButtonElement;
  expect(early.disabled).toBe(true);
  fireEvent.click(early);
  expect(screen.queryByRole("button", { name: "Start in the headset" })).toBeNull();
  line.arrive();
  fireEvent.click(await screen.findByRole("button", { name: "Start in the headset" }));
  await waitFor(() => expect(line.asked).toBe(1));
  expect(document.getElementById("xr-note")).toBeNull();
});
