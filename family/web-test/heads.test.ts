// What a search engine, or a chat app showing a shared link, reads before anyone opens the page.
import { describe, expect, it } from "vitest";

const files = import.meta.glob<string>("../web/*.html", { query: "?raw", import: "default", eager: true });
const map = Object.values(import.meta.glob<string>("../web/public/sitemap.xml", { query: "?raw", import: "default", eager: true }))[0];
const pictures = Object.keys(import.meta.glob("../web/public/*.{jpg,png}")).map((p) => p.split("/").pop());

const pages = Object.entries(files).map(([path, html]) => ({ name: path.split("/").pop()!.replace(".html", ""), doc: new DOMParser().parseFromString(html, "text/html") }));
const meta = (d: Document, key: string) => d.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.getAttribute("content") ?? "";
const address = (name: string) => `https://purna.byharsh.cv/${name === "index" ? "" : name}`;
const open = pages.filter((p) => meta(p.doc, "robots") !== "noindex");

describe("every page's head", () => {
  it("keeps the private pages out of search, and nothing else", () => {
    expect(pages.filter((p) => !open.includes(p)).map((p) => p.name).sort()).toEqual(["404", "doctor", "join"]);
  });

  it.each(open)("$name says what it is, and shows a card when the link is shared", ({ name, doc }) => {
    expect(doc.title).toMatch(/Purna/);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(address(name));
    expect(meta(doc, "description").length).toBeGreaterThan(60);
    expect(meta(doc, "og:url")).toBe(address(name));
    expect(meta(doc, "og:title")).toMatch(/Purna/);
    expect(meta(doc, "og:description")).toBe(meta(doc, "description"));
    expect(pictures).toContain(meta(doc, "og:image").replace("https://purna.byharsh.cv/", ""));
    expect(meta(doc, "og:image:alt")).toMatch(/lamps/);
    expect(meta(doc, "twitter:card")).toBe("summary_large_image");
  });

  it("lists every one of them in the sitemap, except a family's own page", () => {
    for (const { name } of open) expect(map.includes(`<loc>${address(name)}</loc>`), name).toBe(name !== "family");
  });
});
