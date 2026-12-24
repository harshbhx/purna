// A part of a page that doesn't arrive, or breaks, never leaves an empty screen (web/src/lib/part.ts, components/site/safe.tsx).
import { render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { Safe } from "@/components/site/safe";
import { SiteProvider } from "@/components/site/site";
import { en } from "@/lib/site-text";
import { part } from "@/lib/part";

const Instead = ({ who }: { who: string }) => <p>The simple one, for {who}</p>;
afterEach(() => vi.restoreAllMocks());

it("shows the part when it arrives, and what stands in for it when it doesn't", async () => {
  const Came = part<{ who: string }>(() => Promise.resolve({ default: ({ who }) => <p>The live one, for {who}</p> }), Instead);
  const Lost = part<{ who: string }>(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module")), Instead);
  render(<Suspense fallback={null}><Came who="Amma" /><Lost who="Papa" /></Suspense>);
  await screen.findByText("The live one, for Amma");
  expect(screen.getAllByText(/one, for/).map((p) => p.textContent)).toEqual(["The live one, for Amma", "The simple one, for Papa"]);
});

it("puts a plain page with a way on in place of one that breaks", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});      // React says what broke, twice
  const Broken = (): never => { throw new Error("no such lamp"); };
  render(<SiteProvider><Safe><Broken /></Safe></SiteProvider>);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(en.broken.h);
  expect(screen.getByRole("alert").textContent).toContain("Nothing that was saved is lost.");
  screen.getByRole("button", { name: en.offline.again });
  expect(screen.getByRole("link", { name: en.nav.home }).getAttribute("href")).toBe("/");
});
