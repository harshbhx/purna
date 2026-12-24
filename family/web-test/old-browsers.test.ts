// What a clinic's computer with Windows 7 (Chrome 109) or an iPhone 7 (Safari 15) gets for what came after them, and what's older
// still gets (scripts/old-browsers.ts, public/theme.js, public/old-browser.html).
import { existsSync, readFileSync } from "node:fs";
import postcss from "postcss";
import { afterEach, describe, expect, it, vi } from "vitest";
import { numbers, oldBrowsers } from "../scripts/old-browsers";

const styles = (css: string) => postcss([oldBrowsers()]).process(css, { from: undefined }).css.replace(/\s+/g, " ");
/** What's left for a browser that says no to every @supports. */
const asked = (css: string) => { const root = postcss.parse(styles(css)); root.walkAtRules("supports", (a) => { a.remove(); }); return root.toString().replace(/\s+/g, " "); };

describe("the styles an older browser gets", () => {
  it("a missed lamp is a faint one, never the full colour a found one has, whatever a browser can mix", () => {
    const tailwind = ".diya-dark{fill:var(--left)}@supports (color:color-mix(in lab,red,red)){.diya-dark{fill:color-mix(in srgb,var(--left) 8%,transparent)}}";
    expect(styles(tailwind)).toBe(".diya-dark{fill:rgb(var(--left-rgb) / 8%)}");
    const own = readFileSync("web/src/styles.css", "utf8").match(/\.diya-dark \{[^}]*\}/)![0];
    expect(asked(own)).toContain("fill: rgb(var(--left-rgb) / 8%)");
  });
  it("a button under the mouse keeps words that can be read on it", () => {
    expect(asked(".a:hover{background-color:var(--foreground)}@supports (color:color-mix(in lab,red,red)){.a:hover{background-color:color-mix(in oklab,var(--foreground) 7%,transparent)}}")).toBe(".a:hover{background-color:rgb(var(--foreground-rgb) / 7%)}");
    expect(asked(".b{border-color:#ffffff29}@supports (color:color-mix(in lab,red,red)){.b{border-color:color-mix(in oklab,var(--color-white) 16%,transparent)}}")).toBe(".b{border-color:rgb(255 255 255 / 16%)}");
  });
  it("the numbers of a colour go wherever the colour goes: another theme, a dark panel, paper", () => {
    expect(styles(":root{--left:var(--amber);--amber:#c97400}")).toBe(":root{--left:var(--amber);--left-rgb:var(--amber-rgb);--amber:#c97400;--amber-rgb:201 116 0}");
    expect(styles(".on-marigold{--border:rgb(42 17 64 / 0.22)}")).toContain("--border-rgb:42 17 64");
    expect(styles("#main{--foreground:#1d0e2d !important}")).toContain("--foreground-rgb:29 14 45 !important");
    expect([numbers("#fff"), numbers("#2a114038"), numbers("var(--night)")]).toEqual(["255 255 255", "42 17 64", "var(--night-rgb)"]);
  });
  it("a colour nobody has numbers for stops the build, and isn't left out in silence", () => {
    expect(() => styles(".x{fill:color-mix(in srgb, var(--new-one) 20%, transparent)}")).toThrow(/--new-one is used half see-through/);
  });
  it("what's mixed into the ground it lies on is asked for first, and is faint where it can't be", () => {
    const lane = ".cl-lane{background:color-mix(in srgb, var(--foreground) 8%, var(--card))}";
    expect(asked(lane)).toBe(".cl-lane{background:rgb(var(--foreground-rgb) / 8%)}");
    expect(styles(lane)).toContain("@supports (color: color-mix(in lab, red, red)){.cl-lane{background:color-mix(in srgb, var(--foreground) 8%, var(--card))}}");
  });
  it("a round is as tall as the screen in a browser that has never heard of dvh", () => {
    expect(styles(".h-dvh{height:100dvh}")).toBe(".h-dvh{height:100vh;height:100dvh}");
    // With a variable in it, a browser finds out too late that it can't: the line before would be gone.
    expect(asked(".a{--pic:calc(100dvh - 22px)}.b{top:calc(100cqh - var(--bar))}")).toBe(".a{--pic:calc(100vh - 22px)}.b{top:calc(100vh - var(--bar))}");
    expect(styles(".b{top:calc(100cqh - var(--bar))}")).toContain("@supports (width: 1cqw){.b{top:calc(100cqh - var(--bar))}}");
    expect(styles("body{overflow-x:clip}")).toBe("body{overflow-x:hidden;overflow-x:clip}");
  });
});

describe("a browser from before all that", () => {
  const script = readFileSync("web/public/theme.js", "utf8"), page = readFileSync("web/public/old-browser.html", "utf8");
  const sent = () => { const replace = vi.fn(); new Function("location", script)({ href: "https://purna.byharsh.cv/family", protocol: "https:", hostname: "purna.byharsh.cv", pathname: "/family", search: "", replace }); return replace.mock.calls.map((c) => c[0] as string); };
  afterEach(() => vi.unstubAllGlobals());
  it("is sent to a page it can show; one that can show ours stays", () => {
    expect(sent()).toEqual([]);
    vi.stubGlobal("CSSLayerBlockRule", undefined);                            // Chrome 98, Safari 15.3
    expect(sent()).toEqual(["/old-browser"]);
    vi.stubGlobal("CSSLayerBlockRule", class {});
    vi.stubGlobal("CSS", { supports: (what: string) => what !== "translate" });  // Chrome 103
    expect(sent()).toEqual(["/old-browser"]);
    vi.stubGlobal("CSSLayerBlockRule", undefined);
    vi.stubGlobal("CSS", undefined);                                          // no CSS.supports at all
    expect(sent()).toEqual(["/old-browser"]);
  });
  it("which needs nothing newer than they are, and leads to things that are there", () => {
    expect(page).not.toMatch(/<script|var\(|\b(flex|grid|clamp|min|max|oklch|color-mix|inset|gap)\b\s*[:(]|@(layer|supports|import)|\.(avif|webp|woff2)/);
    for (const [, to] of page.matchAll(/(?:href|src)="(\/[^"]+)"/g)) expect(existsSync(`web/public${to}`), to).toBe(true);
    expect(page).toContain('content="noindex"');
  });
});
