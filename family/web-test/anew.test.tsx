// "Try again", where a part of the page didn't arrive (lib/part.ts, components/site/anew.tsx). Browsers remember that a part
// failed, so asking the same way again is no use, and Safari takes that memory along when the page is opened again.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveCard } from "@/components/purna/play/save-card";
import { Anew } from "@/components/site/anew";
import { getKey, setKey } from "@/lib/api";
import { HERE } from "@/lib/own";
import { PLAY } from "@/lib/play-text";
import { Family } from "@/pages/Family";
import { roundsUntil } from "./fake-family";

// The code of a page that's kept on this device alone: the part that doesn't come.
vi.mock("@/lib/on-device", () => { throw new TypeError("Failed to fetch dynamically imported module"); });

const PARTS = ["/assets/FamilyApp-abc.js", "/assets/csv-def.js"];
let asked: string[], opened: number, answer: (url: string, cache?: RequestCache) => Promise<Response>;

beforeEach(() => {
  asked = [];
  opened = 0;
  answer = async () => new Response("export {}");
  for (const href of PARTS) document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href }));
  const real = window.location;
  vi.stubGlobal("location", { get href() { return real.href; }, get hash() { return real.hash; }, get pathname() { return real.pathname; }, get search() { return real.search; }, get origin() { return real.origin; }, reload: () => { opened++; } });
  vi.stubGlobal("fetch", (url: string, o?: RequestInit) => { asked.push(new URL(url, real.href).pathname); return answer(url, o?.cache); });
});
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); document.head.querySelectorAll("link[rel=modulepreload]").forEach((l) => l.remove()); vi.unstubAllGlobals(); });

const press = (name: string | RegExp = /./) => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });

describe("Try again, where a part of the page didn't arrive", () => {
  it("asks for every part itself, and opens the page again when they're all here", async () => {
    let arrive = () => {};
    answer = (url) => (url.includes("FamilyApp") ? new Promise((done) => { arrive = () => done(new Response("export {}")); }) : Promise.resolve(new Response("export {}")));
    render(<Anew />);
    expect(screen.getByRole("button").textContent).toBe("Try again");
    await press();
    expect([asked, opened, screen.getByRole("button").textContent]).toEqual([PARTS, 0, "Opening…"]);
    await press();                                                 // a second press while it's asking
    expect(asked).toEqual(PARTS);
    await act(async () => arrive());
    expect(opened).toBe(1);
  });

  it("stays where it is while there's still no line, and can be pressed again", async () => {
    answer = async () => { throw new TypeError("Load failed"); };
    render(<Anew />);
    await press();
    expect([opened, screen.getByRole("button").textContent]).toEqual([0, "Try again"]);
    answer = async () => new Response("export {}");
    await press();
    expect(opened).toBe(1);
  });

  it("opens the page again when a part is gone because the site was renewed: the new page asks for the new ones", async () => {
    answer = async () => new Response("Not found", { status: 404 });
    render(<Anew />);
    await press();
    expect(opened).toBe(1);
  });

  it("asks past the browser's memory for a part it was told isn't there, before it opens the page, and only for that one", async () => {
    // During an update one of Cloudflare's servers may not have a part yet, and its "not there" is kept for a year.
    let had = 0;
    answer = async (url, cache) => (url.includes("FamilyApp") && cache !== "reload" ? new Response("Not found", { status: 404 }) : new Response(url.includes("FamilyApp") ? `${++had}, and opened ${opened}` : "export {}"));
    render(<Anew />);
    await press();
    expect([asked, had, opened]).toEqual([[...PARTS, PARTS[0]], 1, 1]);
  });
});

describe("A page that's only on this device, when its code didn't come", () => {
  it("opens the page again for Try again: the same question would be answered from memory", async () => {
    setKey(HERE);
    render(<Family />);
    expect(await screen.findByRole("heading", { level: 1, name: "We can’t reach Purna just now" })).toBeTruthy();
    await press("Try again");
    expect([opened, getKey()]).toEqual([1, HERE]);
  });

  it("says a round didn't save, and puts Try again where Save was", async () => {
    const t = PLAY.en;
    render(<SaveCard session={roundsUntil(0)[0]} t={t} />);
    fireEvent.click(screen.getByRole("switch", { name: "Only on this device" }));
    fireEvent.change(screen.getByLabelText(t.saveName), { target: { value: "Nani" } });
    await press(t.keep);
    expect((await screen.findByRole("alert")).textContent).toBe(t.saveFail);
    const again = screen.getByRole("button", { name: "Try again" });
    expect([document.activeElement, screen.queryByRole("button", { name: t.keep })]).toEqual([again, null]);
    await press("Try again");
    expect(opened).toBe(1);
  });
});
