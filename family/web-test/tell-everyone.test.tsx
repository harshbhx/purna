// What everybody has to be told stands above every page, in the language it's read in (lib/tell-everyone.ts).
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { LANGS, type Lang } from "@/lib/lang";
import { loadText } from "@/lib/site-text";
import { learn } from "@/lib/words/learn";
import { Doctor } from "@/pages/Doctor";
import { Families } from "@/pages/Families";
import { Family } from "@/pages/Family";
import { Therapists } from "@/pages/Therapists";
import { demo, fakeServer, KEY, meOf } from "./fake-family";

const said = vi.hoisted(() => Object.fromEntries(["en", "es", "fr", "pt", "hi", "gu"].map((l) => [l, `Everybody has to know this, in ${l}.`])));
vi.mock("@/lib/tell-everyone", () => ({ TELL: { say: said, more: { href: "/docs/security", say: { ...said, en: "What happened, hour by hour", gu: "Everything, in gu" } } } }));

const open = async (page: React.ReactNode, lang: Lang = "en") => { const first = await loadText(lang, learn); render(<SiteProvider first={first}>{page}</SiteProvider>); return waitFor(() => { const el = document.getElementById("told"); expect(el).toBeTruthy(); return el!; }); };
const above = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("something everybody has to be told", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); history.replaceState(null, "", "/"); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("stands above a public page, in the reader's language, with a link to the whole story", async () => {
    const told = await open(<Families />, "gu");
    expect(told.textContent).toBe("Everybody has to know this, in gu. Everything, in gu");
    expect(told.querySelector("a")!.getAttribute("href")).toBe("/docs/security");
    expect([told.lang, above(told, screen.getAllByRole("banner")[0])]).toEqual(["gu", true]);
  });

  it("is in English above a page that's only in English", async () => {
    const told = await open(<Therapists />, "gu");
    expect([told.lang, told.textContent]).toEqual(["en", "Everybody has to know this, in en. What happened, hour by hour"]);
  });

  it("stands above the family's own page, on every tab", async () => {
    localStorage.setItem("purna.familyKey", KEY);
    history.replaceState(null, "", "/family#therapist");
    fakeServer(() => meOf(demo), demo);
    const told = await open(<Family />, "hi");
    expect(told.textContent).toContain("in hi.");
    await screen.findByRole("heading", { level: 1 });
    expect(above(document.getElementById("told")!, screen.getAllByRole("banner")[0])).toBe(true);
  });

  it("stands above the therapist's page", async () => {
    history.replaceState(null, "", "/doctor");
    const told = await open(<Doctor />, "fr");
    expect([told.lang, above(told, await screen.findByRole("heading", { level: 1 }))]).toEqual(["en", true]);
  });
});

it("says something in every language, when there is something to say", async () => {
  const { TELL } = await vi.importActual<typeof import("@/lib/tell-everyone")>("@/lib/tell-everyone");
  // Never that there's nothing: on the day it's needed, this mustn't keep it from going live.
  for (const words of TELL ? [TELL.say, ...(TELL.more ? [TELL.more.say] : [])] : []) for (const { code } of LANGS) expect(words[code].trim(), code).not.toBe("");
});
