// The key in an invite opens everything a family has, and the one in a therapist's link opens what they may see. Either may
// travel in a message somebody sends, and in no address that a browser would fetch from anybody else's server: an address on
// a chat's own website once carried it there. So: no page knows such an address, and on every kind of device the ways to
// send a link hand it to the device, to an app on it, or to the clipboard.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setKey } from "@/lib/api";
import { Family } from "@/pages/Family";
import { fakeServer, KEY, meOf, press, roundsUntil, TOKEN } from "./fake-family";
import { setReducedMotion } from "./setup";

/** Websites that take a message, a link or a picture's text as part of their address. */
const TAKES_WORDS = /\b(wa\.me|(?:api|web|chat|go)\.whatsapp\.com|t\.me\/share|telegram\.me|m\.me\/|(?:facebook|linkedin)\.com\/(?:sharer|share|dialog)|(?:twitter|x)\.com\/(?:intent|share)|line\.me\/R|viber\.com|mail\.google\.com|calendar\.google\.com|outlook\.(?:live|office)\.com|api\.qrserver\.com|chart\.googleapis\.com|quickchart\.io)/i;

const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : [p]; });

/** Every address on the page that points somewhere, and every one that was opened or asked for. */
let asked: string[] = [];
const addresses = () => [...asked, ...[...document.querySelectorAll("*")].flatMap((e) => ["href", "src", "srcset", "action", "formaction", "data", "ping", "poster"].map((a) => e.getAttribute(a) ?? "")).filter(Boolean)];
const plain = (s: string) => { let now = s; for (let i = 0; i < 3; i++) try { now = decodeURIComponent(now); } catch { break; } return now; };
/** The ones on the web, away from our own site, with a key in them. There may never be any. */
const leaks = () => addresses().filter((a) => { try { const u = new URL(a, location.href); return /^(https?|wss?|ftp):$/.test(u.protocol) && u.origin !== location.origin && [KEY, TOKEN].some((k) => plain(a).includes(k)); } catch { return false; } });

/** A phone or a laptop with a share menu; a phone without one (a page open inside another app); a computer without one. */
type Kind = "share menu" | "phone" | "computer";
const share = vi.fn(async () => {}), writeText = vi.fn(async (_: string) => {});
function on(kind: Kind) {
  Object.defineProperty(navigator, "share", { value: kind === "share menu" ? share : undefined, configurable: true });
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const was = window.matchMedia;
  vi.stubGlobal("matchMedia", (q: string) => (q === "(pointer: coarse)" ? { matches: kind === "phone", media: q, addEventListener() {}, removeEventListener() {} } : was(q)));
}

const rounds = roundsUntil(1);
/** Opens the way to send each of the two links, and says what's in it. */
const LINKS: [name: string, open: () => Promise<{ box: HTMLElement; url: string; line: RegExp }>][] = [
  ["the family's invite", async () => {
    history.replaceState(null, "", "/family#family");
    render(<Family />);
    fireEvent.click(await screen.findByRole("button", { name: "Show the invite" }));
    await waitFor(() => expect(document.getElementById("invite-link")).not.toBeNull());
    return { box: document.getElementById("invite-link")!, url: `${location.origin}/join#k=${KEY}`, line: /Nani/ };
  }],
  ["the therapist's link", async () => {
    history.replaceState(null, "", "/family#therapist");
    render(<Family />);
    fireEvent.click(await screen.findByRole("button", { name: "Make a link" }));
    await waitFor(() => expect(document.getElementById("share-new")).not.toBeNull());
    return { box: document.getElementById("share-new")!, url: `${location.origin}/doctor#t=${TOKEN}`, line: /^Here are Nani’s practice rounds with Purna\./ };
  }],
];

describe("A key stays with the people it's for", () => {
  beforeEach(() => {
    localStorage.clear();
    setKey(KEY);
    setReducedMotion(true);
    share.mockClear();
    writeText.mockClear();
    asked = [];
    fakeServer(() => meOf(rounds));
    vi.stubGlobal("open", (a: string) => { asked.push(String(a)); return null; });
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); Reflect.deleteProperty(navigator, "share"); setReducedMotion(false); localStorage.clear(); history.replaceState(null, "", "/"); });

  it("no page of ours knows a website that takes a message in its address", () => {
    const web = resolve(__dirname, "../web"), code = [...files(join(web, "src")), ...files(join(web, "public")), ...readdirSync(web).map((n) => join(web, n)), ...files(resolve(__dirname, "../src"))].filter((p) => /\.(tsx?|m?js|html|svg|webmanifest)$/.test(p));
    expect(code.length).toBeGreaterThan(200);
    // One does, and has no key to give: Google Calendar's form, for a reminder on Android. It gets a time, "A round with Purna" and the
    // address of /play, and the page says so before it's pressed (web-test/first-round.test.tsx).
    expect(code.filter((p) => TAKES_WORDS.test(readFileSync(p, "utf8"))).map((p) => p.replace(web, "web"))).toEqual(["web/src/lib/calendar.ts"]);
    expect(code.filter((p) => /googleOnce/.test(readFileSync(p, "utf8"))).map((p) => p.replace(web, "web")).sort()).toEqual(["web/src/components/purna/play/next-one.tsx", "web/src/lib/calendar.ts"]);
  });

  describe.each(LINKS)("%s", (_, open) => {
    it.each(["share menu", "phone", "computer"] as const)("on a device of this kind: %s", async (kind) => {
      on(kind);
      const { box, url, line } = await open(), $ = within(box);
      expect(box.querySelector(".linkbox")!.textContent).toBe(url);
      if (kind === "share menu") {
        await press($.getByRole("button", { name: "WhatsApp and more" }));
        expect(share).toHaveBeenCalledWith({ title: expect.any(String), text: expect.stringMatching(line), url });
        expect($.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
      } else if (kind === "phone") {
        // The app on the phone, by the name it has there. Nothing on the web is asked, and no tab opens for it.
        const app = $.getByRole("link", { name: "WhatsApp" });
        expect(app.getAttribute("href")).toMatch(/^whatsapp:\/\/send\?text=/);
        expect(app.hasAttribute("target")).toBe(false);
        expect(new URL(app.getAttribute("href")!).searchParams.get("text")).toMatch(line);
        expect(new URL(app.getAttribute("href")!).searchParams.get("text")!.endsWith(`\n${url}`)).toBe(true);
      } else {
        expect($.getByRole("status").textContent).toBe("");
        await press($.getByRole("button", { name: "WhatsApp" }));
        await waitFor(() => expect($.getByRole("status").textContent).toBe("Copied. Now paste it in WhatsApp."));
        expect(writeText.mock.calls[0][0]).toMatch(line);
        expect(writeText.mock.calls[0][0].endsWith(`\n${url}`)).toBe(true);
      }
      await act(async () => { fireEvent.click($.getByRole("button", { name: /^Copy the (link|invite)$/ })); });
      expect(writeText).toHaveBeenLastCalledWith(url);
      // Whatever was pressed, and whatever the page offers: nobody else's server hears of it.
      expect(leaks()).toEqual([]);
    });
  });

  it("would notice: the address that was there before is one of those", () => {
    asked = [`https://${"wa"}.me/?text=${encodeURIComponent(`Nani\n${location.origin}/join#k=${KEY}`)}`];
    expect(leaks()).toHaveLength(1);
  });
});
