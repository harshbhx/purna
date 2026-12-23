// The brand pack: every download is really there and is what it says, the words are true and fit, and the page hands them over.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ABOUT, BIO, COVERS, HOST, KIT_MB, PAPER, POSTS, STORIES } from "@/components/brand/pack";
import { SiteProvider } from "@/components/site/site";
import { CONTACT, SITE } from "@/lib/facts";
import { Brand } from "@/pages/Brand";
import { PAGES } from "../scripts/pages";

const PUBLIC = resolve(process.cwd(), "web/public"), file = (p: string) => resolve(PUBLIC, `.${p}`), bytes = (p: string) => readFileSync(file(p)), text = (p: string) => readFileSync(file(p), "utf8");
/** How each kind of file starts. */
const STARTS: Record<string, RegExp> = { pdf: /^%PDF/, zip: /^PK/, docx: /^PK/, jpg: /^\xff\xd8\xff/, png: /^\x89PNG/, webp: /^RIFF....WEBP/s, svg: /^<svg/, html: /^<!doctype html>/, md: /^# / };
/** Width and height of a JPEG, from its own header. */
function jpeg(p: string): [number, number] {
  const b = bytes(p);
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  throw new Error(`${p} has no size`);
}
/** The names inside a zip, from the list at its end. */
function zipped(p: string): string[] {
  const b = bytes(p), end = b.lastIndexOf("PK\x05\x06", undefined, "latin1"), names: string[] = [];
  for (let i = b.readUInt32LE(end + 16), n = b.readUInt16LE(end + 10); n--; ) { const len = b.readUInt16LE(i + 28); names.push(b.toString("utf8", i + 46, i + 46 + len)); i += 46 + len + b.readUInt16LE(i + 30) + b.readUInt16LE(i + 32); }
  return names;
}
/** A PDF's boxes in millimetres, page by page. */
const boxes = (p: string, name = "MediaBox") => [...bytes(p).toString("latin1").matchAll(new RegExp(`/${name}\\s*\\[\\s*([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)`, "g"))].map((m) => [m[3], m[4]].map((v, i) => Math.round(((Number(v) - Number(m[i + 1])) * 25.4) / 72)));
/** What nobody may read about Purna, anywhere in the pack. */
const NEVER = /rehab|\btreat|\bcure|\brecover|\bpatients?\b|\bgame|proven|underway|approved|under way|clinical trial|tried with/i;
const show = () => render(<SiteProvider><Brand /></SiteProvider>);

describe("what's in the pack", () => {
  it("has every file the page offers, and each one is the kind it says", () => {
    show();
    const links = [...document.querySelectorAll<HTMLAnchorElement>("a[download]")].map((a) => a.getAttribute("href")!);
    expect(links.length).toBeGreaterThan(50);
    for (const l of links) {
      expect(existsSync(file(l)), l).toBe(true);
      expect(bytes(l).toString("latin1", 0, 20), l).toMatch(STARTS[l.split(".").pop()!]);
    }
    expect(new Set(links)).toEqual(new Set([...links, ...PAPER.flatMap((s) => s.files.map(([, f]) => `/logos/paper/${f}`)), ...POSTS.flatMap((p) => ["tall", "wide"].map((x) => `/logos/posts/purna-post-${p.id}-${x}.jpg`))]));
  });
  it("draws every picture at the size its network asks for", () => {
    for (const p of POSTS) { expect(jpeg(`/logos/posts/purna-post-${p.id}-tall.jpg`), p.id).toEqual([1080, 1350]); expect(jpeg(`/logos/posts/purna-post-${p.id}-wide.jpg`), p.id).toEqual([1200, 675]); }
    for (const s of STORIES) expect(jpeg(`/logos/stories/purna-story-${s.id}.jpg`), s.id).toEqual([1080, 1920]);
    for (const c of COVERS) expect(jpeg(`/logos/social/purna-cover-${c.id}.jpg`), c.id).toEqual([c.w, c.h]);
  });
  it("prints on the paper it says, and tells a printer where to cut Harsh's card", () => {
    expect(boxes("/logos/paper/purna-poster-a4.pdf")).toEqual([[210, 297]]);
    expect(boxes("/logos/paper/purna-poster-letter.pdf")).toEqual([[216, 279]]);
    expect(boxes("/logos/paper/purna-leaflet-to-fold.pdf")).toEqual([[297, 210], [297, 210]]);
    expect(boxes("/logos/paper/purna-leaflet-to-read.pdf")).toEqual([[148, 210], [148, 210], [148, 210], [148, 210]]);
    expect(boxes("/logos/paper/purna-letterhead.pdf")).toEqual([[210, 297]]);
    expect(boxes("/logos/paper/purna-business-card.pdf", "TrimBox")).toEqual([[89, 51], [89, 51]]);
    expect(boxes("/logos/paper/purna-business-card.pdf", "BleedBox")).toEqual([[95, 57], [95, 57]]);
  });
  it("packs all of it into one zip that Cloudflare will serve, as heavy as the button says", () => {
    const names = zipped("/logos/purna-brand.zip"), mb = statSync(file("/logos/purna-brand.zip")).size / 1e6;
    expect(mb).toBeLessThan(25);
    expect(Math.abs(mb - KIT_MB), `the kit weighs ${mb.toFixed(1)} MB: change KIT_MB in pack.ts`).toBeLessThan(1);
    const inside = (n: string) => expect(names, n).toContain(`purna-brand/${n}`);
    for (const n of ["READ ME.txt", "Fonts/Licence (SIL Open Font License).txt", "Logo/purna-logo.svg", "Logo/purna-logo-one-colour-white.png", "Logo/Flower/purna-flower.svg", "Logo/App icon/icon-512.png", "Social/purna-profile.png", "Posts/purna-captions.md"]) inside(n);
    for (const p of POSTS) for (const x of ["tall", "wide"]) inside(`Posts/purna-post-${p.id}-${x}.jpg`);
    for (const s of STORIES) inside(`Posts/Stories/purna-story-${s.id}.jpg`);
    for (const c of COVERS) inside(`Social/purna-cover-${c.id}.jpg`);
    for (const [, f] of PAPER.flatMap((s) => s.files)) inside(`Paper/${f}`);
  });
  it("gives each of the new pages a link picture of its own", () => {
    const cards = ["/results", "/pilot", "/trust", "/partners"].map((path) => PAGES.find((p) => p.path === path)!);
    expect(cards.map((p) => p.card)).toEqual(["results", "pilot", "trust", "partners"]);
    for (const p of cards) { expect(jpeg(`/og/${p.card}.jpg`), p.path).toEqual([1200, 630]); expect(p.cardAlt, p.path).toMatch(/^Purna\. .{20,}/); }
  });
});

describe("the words in it", () => {
  it("fit where they go, and describe every picture", () => {
    for (const p of POSTS) {
      expect(p.words.replace(/https:\/\/\S+/g, "x".repeat(23)).length, `${p.id} is too long for X`).toBeLessThanOrEqual(280);
      expect(p.words, p.id).toContain(SITE);
      expect(p.alt.length, p.id).toBeGreaterThan(60);
    }
    expect(BIO.length, "X cuts a longer bio").toBeLessThanOrEqual(160);
    const count = (i: number) => ABOUT[i].text.split(/\s+/).length;
    expect([count(1), count(2)]).toEqual([50, 100]);
  });
  it("promise nothing Purna can't keep, and say when a player is simulated", () => {
    for (const s of [...POSTS.flatMap((p) => [p.words, p.alt]), ...STORIES.map((x) => x.alt), ...ABOUT.map((a) => a.text), ...PAPER.map((p) => p.line)]) expect(s).not.toMatch(NEVER);
    for (const id of ["flower", "search"]) { const p = POSTS.find((x) => x.id === id)!; expect(p.words, id).toMatch(/simulated/); expect(p.alt, id).toMatch(/Simulated player/); }
    expect(ABOUT[2].text).toMatch(/not a medical device\. First pilot in preparation\.$/);
  });
  it("say where a fact comes from", () => {
    for (const id of ["plate", "daisy", "number", "here"]) expect(POSTS.find((p) => p.id === id)!.source, id).toMatch(/https:\/\//);
  });
  it("are the same in captions.md, for anyone who takes the kit", () => {
    const md = text("/logos/posts/purna-captions.md");
    for (const p of POSTS) for (const s of [p.words, p.alt, p.source ?? ""]) expect(md, p.id).toContain(s);
    for (const s of STORIES) expect(md).toContain(s.alt);
  });
  it("sign an email in a way Gmail keeps: no style sheet, no script, and a picture that's on the site", () => {
    const html = text("/logos/paper/purna-email-signature.html"), src = /<img src="([^"]+)"/.exec(html)![1];
    expect(html).not.toMatch(/<style|<script|class=|\.svg/);
    expect(html.length).toBeLessThan(10_000);
    expect(existsSync(file(src.replace(SITE, "")))).toBe(true);
    expect(html).toContain(`mailto:${CONTACT}`);
    expect(html).toContain(HOST);
    expect(html.replace(/#[0-9a-f]{6}/g, "")).not.toMatch(/\+?\d[\d\s-]{8,}/);          // no phone number, ever
  });
});

describe("the page", () => {
  it("says where Purna stands, in plain words", () => {
    show();
    const facts = document.getElementById("facts")!.textContent!;
    expect(facts).toContain("First pilot in preparation. The headset version runs in simulators so far.");
    expect(facts).not.toMatch(/tried with|patients/);
  });
  it("opens a post with its words, its description and both sizes, and copies the words", async () => {
    const copied = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText: copied }, configurable: true });
    show();
    fireEvent.click(screen.getByRole("button", { name: "4 in 10: words and description" }));
    const box = within(await screen.findByRole("dialog", { name: "4 in 10" })), p = POSTS.find((x) => x.id === "number")!;
    expect(box.getByText(p.words)).toBeTruthy();
    expect(box.getByRole("img", { name: p.alt })).toBeTruthy();
    expect(box.getByRole("link", { name: /Wide/ }).getAttribute("href")).toBe("/logos/posts/purna-post-number-wide.jpg");
    fireEvent.click(box.getByRole("button", { name: "Copy the words" }));
    expect(copied).toHaveBeenCalledWith(p.words);
    expect(await box.findByText("Copied")).toBeTruthy();
  });
  it("turns one of Harsh's cards round, and says in words what that shows", () => {
    show();
    const cards = screen.getByRole("button", { name: "Turn one of the two cards round" }), says = () => cards.closest("figure")!.querySelector("figcaption")!.textContent;
    expect(says()).toMatch(/The edge cuts the flower in half/);
    fireEvent.click(cards);
    expect(cards.getAttribute("aria-pressed")).toBe("true");
    expect(says()).toMatch(/the flower is whole/);
  });
});
