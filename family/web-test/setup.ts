// jsdom lacks a few browser APIs that the pages use.
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { clearKey } from "@/lib/api";
import { forgetMaking } from "@/lib/making";
import { LANGS } from "@/lib/lang";
import { learn } from "@/lib/words/learn";

afterEach(() => cleanup());
// Every page begins with nothing in its memory.
afterEach(() => { clearKey(); forgetMaking(); });
// A page fetches its language before it speaks it. Here every language is there from the start.
await Promise.all(LANGS.map((l) => learn(l.code)));

let reduce = false;
export function setReducedMotion(on: boolean) { reduce = on; }

// (A test that runs in Node itself has no window: scripts that build the site.)
if (typeof window !== "undefined") Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduce : false,
    media: query, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
  }),
});
// Nor does it know what the oldest browsers Purna is made for came with; without it, theme.js sends it away as one that's too old.
if (typeof window !== "undefined") Object.assign(window, { CSSLayerBlockRule: class {}, CSS: { ...window.CSS, supports: () => true } });
class IO { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } root = null; rootMargin = ""; thresholds = []; }
class RO { observe() {} unobserve() {} disconnect() {} }
Object.assign(globalThis, { IntersectionObserver: IO, ResizeObserver: RO });
if (typeof window !== "undefined") window.scrollTo = () => {};
// No canvas in jsdom: the home page keeps its still picture, and /play its flat table.
if (typeof window !== "undefined") HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement["getContext"];
