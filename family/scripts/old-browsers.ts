// What a browser of 2022 gets for the things it doesn't know. A clinic's computer with Windows 7 or 8 stays at Chrome or Edge 109
// or Firefox 115, an iPhone 7 at Safari 15. Four things came after them, and each fails in a way that says something untrue or
// hides something:
// - color-mix (Chrome 111, Safari 16.2): a tint of 8 percent became the full colour, or black. A lamp that was missed looked like one
//   that was found. Now every colour that's used half see-through has its three numbers beside it (--foreground-rgb: 42 17 64), and
//   the tint is made of those, which every browser can.
// - dvh, svh, lvh (Chrome 108): a round had no height at all, and the screen stayed white. They get vh first.
// - cqw, cqh (Chrome 105, Safari 16): the plate on the home page lay over the words. They get vw and vh first.
// - overflow: clip (Safari 16): a page slid sideways, or was drawn at a quarter of its size. It gets hidden first.
// Anything older than that is sent to public/old-browser.html by public/theme.js. Which browsers those are: docs/06-TESTING.md §4.
import type { AcceptedPlugin, AtRule, Declaration, Rule } from "postcss";

/** The oldest browsers a page is made for (vite.config.ts builds the scripts for them too). theme.js asks for what came with them. */
export const OLDEST = ["chrome104", "edge104", "firefox102", "safari15.4"];

/** The colours of styles.css that are used half see-through somewhere, and those they're made of. One that's missing here stops the build. */
const COLOURS = new Set(["foreground", "muted", "muted-foreground", "border", "input", "ring", "danger", "left", "right", "night", "night-700", "night-line", "night-muted", "marigold", "amber", "violet", "lilac"]);
const named = (name: string) => { if (!COLOURS.has(name)) throw new Error(`--${name} is used half see-through: add it to COLOURS in scripts/old-browsers.ts, so older browsers have its numbers`); return name; };

/** "42 17 64" for #2a1140, for rgb(42 17 64 / 0.22), and for a colour that is another one: that one's numbers. */
export function numbers(colour: string): string {
  const other = /^var\(--([\w-]+)\)$/.exec(colour), hex = /^#([\da-f]{3,8})$/i.exec(colour)?.[1], rgb = /^rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(colour);
  if (other) return `var(--${named(other[1])}-rgb)`;
  if (rgb) return rgb.slice(1, 4).join(" ");
  if (!hex) throw new Error(`"${colour}" isn't a colour old-browsers.ts can read`);
  return [0, 1, 2].map((i) => parseInt(hex.length < 6 ? hex[i] + hex[i] : hex.slice(i * 2, i * 2 + 2), 16)).join(" ");
}

/** One of our colours, how much of it, and what it's mixed into: nothing, or the ground it lies on anyway. */
const TINT = /color-mix\(in \w+,\s*var\(--([\w-]+)\)\s+([\d.]+%|var\(--[\w-]+\)),\s*(transparent|var\(--(?:background|card|petal-bg)\))\)/g;
const PLAIN: Record<string, string> = { "color-white": "255 255 255", "color-black": "0 0 0" };
const tint = (value: string) => value.replace(TINT, (_, name: string, much: string) => `rgb(${PLAIN[name] ?? `var(--${named(name)}-rgb)`} / ${much})`);
/** The rule once more behind itself, with this one line, for browsers that know what it asks. */
function onlyWhere(d: Declaration, ask: string, value: string, make: (o: { name: string; params: string }) => AtRule) {
  const rule = d.parent as Rule, at = make({ name: "supports", params: ask }), again = rule.clone();
  again.removeAll();
  again.append(d.clone({ value }));
  at.append(again);
  rule.after(at);
}

export const oldBrowsers = (): AcceptedPlugin => ({
  postcssPlugin: "purna-old-browsers",
  OnceExit(root, { AtRule }) {
    const make = (o: { name: string; params: string }) => new AtRule(o);
    // Tailwind's own answer to a missing color-mix is the full colour, and the tint in a block of its own. The tint is enough.
    root.walkAtRules("supports", (at) => {
      if (!/color-mix/.test(at.params)) return;
      at.walkRules((rule) => {
        const kept = rule.nodes.filter((n) => n.type === "decl" && /color-mix/.test(n.value) && tint(n.value) === n.value);
        const plain = rule.clone();
        plain.walkDecls((d) => { if (/color-mix/.test(d.value) && tint(d.value) === d.value) d.remove(); else d.value = tint(d.value); });
        if (plain.nodes.length) { const before = at.prev(); if (before?.type === "rule" && before.selector === rule.selector) before.walkDecls((d) => { if (plain.nodes.some((n) => n.type === "decl" && n.prop === d.prop)) d.remove(); }); if (before?.type === "rule" && !before.nodes.length) before.remove(); at.before(plain); }
        rule.nodes.filter((n) => !kept.includes(n)).forEach((n) => n.remove());
        if (!rule.nodes.length) rule.remove();
      });
      if (!at.nodes?.length) at.remove();
    });
    const all: Declaration[] = [];
    root.walkDecls((d) => { all.push(d); });
    for (const d of all) {
      if (d.parent?.type !== "rule") continue;
      const inside = (what: RegExp) => { for (let p = d.parent?.parent; p; p = p.parent as typeof p) if (p.type === "atrule" && (p as AtRule).name === "supports" && what.test((p as AtRule).params)) return true; return false; };
      const colour = /^--([\w-]+)$/.exec(d.prop)?.[1];
      if (colour && COLOURS.has(colour) && !/%$/.test(d.value)) d.cloneAfter({ prop: `${d.prop}-rgb`, value: numbers(d.value) });
      // In our own style files a tint stands by itself. Over nothing it's the same colour either way; over the ground it lies on, the browsers that can go on mixing.
      if (/color-mix/.test(d.value) && !inside(/color-mix/) && tint(d.value) !== d.value) {
        if (!/transparent\)/.test(d.value)) onlyWhere(d, "(color: color-mix(in lab, red, red))", d.value, make);
        d.value = tint(d.value);
      }
      for (const [unit, ask] of [[/([\d.])[dsl]v([hw])\b/g, "(height: 1dvh)"], [/([\d.])cq([hw])\b/g, "(width: 1cqw)"]] as const) {
        const plain = d.value.replace(unit, "$1v$2");
        if (plain === d.value || inside(/1(dvh|cqw)/)) continue;
        // A line with a variable in it is only found wanting when it's too late to take the one before, so it's asked for first.
        if (/var\(/.test(d.value) || d.prop.startsWith("--")) { onlyWhere(d, ask, d.value, make); d.value = plain; } else d.cloneBefore({ value: plain });
      }
      if (/^overflow(-[xy])?$/.test(d.prop) && d.value === "clip") d.cloneBefore({ value: "hidden" });
    }
  },
});
