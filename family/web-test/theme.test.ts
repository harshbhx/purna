// The first script on every page (web/public/theme.js), run as the browser runs it: before anything is painted.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { LANGS } from "@/lib/lang";

const script = readFileSync(join(__dirname, "..", "web", "public", "theme.js"), "utf8");
/** Runs it at an address, and says where it sent the browser, if anywhere. */
function open(href: string): string | null {
  const at = new URL(href), replace = vi.fn();
  new Function("location", script)({ href: at.href, protocol: at.protocol, hostname: at.hostname, search: at.search, replace });
  return (replace.mock.calls[0]?.[0] as string) ?? null;
}

it("goes to the same page with the lock when it was opened without one", () => {
  expect(open("http://purna.byharsh.cv/play?check#x")).toBe("https://purna.byharsh.cv/play?check#x");
  expect(open("http://purna.tech/")).toBe("https://purna.tech/");
  expect(open("https://purna.byharsh.cv/play")).toBeNull();
});
it("holds the English words back for whoever reads another language, whichever it is, and for nobody else", () => {
  const waits = (href: string, kept?: string) => { localStorage.clear(); sessionStorage.clear(); if (kept) localStorage.setItem("purna.lang", kept); document.documentElement.removeAttribute("data-wait"); open(href); return document.documentElement.hasAttribute("data-wait"); };
  for (const { code } of LANGS) {
    expect(waits(`https://purna.byharsh.cv/?lang=${code}`), `a link in ${code}`).toBe(code !== "en");
    expect(waits("https://purna.byharsh.cv/", code), `a device that reads ${code}`).toBe(code !== "en");
  }
  expect(waits("https://purna.byharsh.cv/")).toBe(false);
  expect(waits("https://purna.byharsh.cv/?lang=en", "hi")).toBe(false);
  document.documentElement.removeAttribute("data-wait");
  localStorage.clear();
});
it("stays where it is on a computer's own address, where a copy is worked on", () => {
  for (const here of ["http://127.0.0.1:8795/", "http://localhost:5173/", "http://192.168.1.20:5173/play", "http://purna.local/", "http://purna.test/"]) expect(open(here), here).toBeNull();
});
it("leaves www out, because a browser keeps a family's page for one address only", () => {
  expect(open("https://www.purna.tech/join?lang=hi#k=abc")).toBe("https://purna.tech/join?lang=hi#k=abc");
  expect(open("http://www.purna.tech/")).toBe("https://purna.tech/");
  expect(open("https://purna.tech/play")).toBeNull();
});
