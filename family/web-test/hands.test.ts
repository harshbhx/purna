// Presses that a phone's browser makes no click of (web/public/theme.js): a finger that stays for more than half a second, one that
// slides a little, one beside a hand that rests on the glass. Chrome 149 on Android 14 and 17 did nothing at all for each of them.
// jsdom makes no click of a touch by itself, so what a browser would add is added here where it matters.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const script = readFileSync(join(__dirname, "..", "web", "public", "theme.js"), "utf8");
let stop: AbortController, pressed: string[], top = 0;
const id = (s: string) => document.getElementById(s)!;

beforeEach(() => {
  vi.useFakeTimers();
  stop = new AbortController(); pressed = []; top = 0;
  // Every run of the script listens on the same window here, so each test takes its own away again.
  const listen = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation((k: string, f: unknown, o?: unknown) => listen(k, f as EventListener, { ...(typeof o === "object" ? o : { capture: !!o }), signal: stop.signal }));
  document.body.innerHTML = `<div id="root"><button id="start"><span id="word">Start</span></button><button id="other">Other</button><button id="off" disabled>Off</button><label id="side"><input id="left" type="checkbox"><span>Left</span></label>
    <a id="go" data-slot="button" href="#there">Go</a><a id="text" href="#text">a link in a line</a><p id="words">Words</p><svg><g id="lamp" role="button"><circle id="hit"></circle></g></svg></div>`;
  for (const b of document.querySelectorAll("#start, #other, #off, #left, #go, #text, #lamp")) b.addEventListener("click", (e) => { pressed.push(b.id); if (b.tagName === "A") e.preventDefault(); });
  // jsdom lays nothing out: each thing says itself where the finger is on it.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => ({ left: 0, top } as DOMRect));
  new Function("location", script)({ href: "https://purna.byharsh.cv/", origin: "https://purna.byharsh.cv", protocol: "https:", hostname: "purna.byharsh.cv", pathname: "/", search: "", replace: vi.fn() });
});
afterEach(() => { stop.abort(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ""; });

interface Finger { id: number; on: Element; x: number; y: number; r: number }
let glass: Finger[] = [];
beforeEach(() => { glass = []; });
const tell = (type: string, f: Finger, under: Element = f.on) => {
  (document as unknown as { elementFromPoint: () => Element }).elementFromPoint = () => under;
  const t = { identifier: f.id, target: f.on, clientX: f.x, clientY: f.y, radiusX: f.r, radiusY: f.r }, e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { changedTouches: [t], touches: glass.map((g) => ({ identifier: g.id })) });
  f.on.dispatchEvent(e);
  return e;
};
function down(on: string, { n = 1, r = 16 } = {}): Finger { const f = { id: n, on: id(on), x: 100, y: 100, r }; glass.push(f); tell("touchstart", f); return f; }
function slide(f: Finger, dx: number, dy = 0) { f.x += dx; f.y += dy; tell("touchmove", f); }
function up(f: Finger, under?: string) { glass = glass.filter((g) => g !== f); tell("touchend", f, under ? id(under) : f.on); }
const wait = (ms: number) => vi.advanceTimersByTime(ms);
/** What the browser itself makes of a touch, or a mouse. (A script's own click, or one from the keyboard, says 0 there.) */
const click = (on: string, detail = 1) => { id(on).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail })); };

it("presses the button under a finger that stayed for longer than a browser waits", () => {
  const f = down("word");
  wait(900);
  expect(pressed).toEqual([]);                                     // not before it lifts
  up(f); wait(500);
  expect(pressed).toEqual(["start"]);
});

it("at once, where the browser has said that it took it for a long press, and without its menu over a button that's a link", () => {
  const f = down("go");
  wait(600);
  const menu = new Event("contextmenu", { bubbles: true, cancelable: true });
  id("go").dispatchEvent(menu);
  expect(menu.defaultPrevented).toBe(true);
  up(f); wait(0);
  expect(pressed).toEqual(["go"]);
  // A link in a line of words keeps the browser's own menu: to copy it, to open it beside this page.
  const g = down("text"), its = new Event("contextmenu", { bubbles: true, cancelable: true });
  wait(600); id("text").dispatchEvent(its); up(g); wait(500);
  expect([its.defaultPrevented, pressed]).toEqual([false, ["go"]]);
});

it("counts a press that slides a little, and leaves a drag a drag", () => {
  let f = down("start"); slide(f, 9, 4); slide(f, 9, 5); up(f); wait(500);
  expect(pressed).toEqual(["start"]);
  f = down("start"); slide(f, 0, 60); up(f); wait(500);             // pulled down
  f = down("start"); slide(f, 40); slide(f, -40); up(f); wait(500); // away, and back
  f = down("start"); slide(f, 20); up(f, "other"); wait(500);       // it ended on something else
  expect(pressed).toEqual(["start"]);
});

it("counts less of a slide where the page went along with it", () => {
  let f = down("start"); slide(f, 0, 16); top = 8; up(f); wait(500);
  expect(pressed).toEqual(["start"]);
  top = 0; f = down("start"); slide(f, 0, 26); top = 18; up(f); wait(500);
  expect(pressed).toEqual(["start"]);
});

it("is pressed by a finger beside a palm, and the palm presses nothing when it lifts", () => {
  const palm = down("other", { n: 1, r: 90 }), hand = down("other", { n: 2 });
  wait(1500);
  const f = down("start", { n: 3 });
  wait(100);
  up(f); wait(0);
  expect(pressed).toEqual(["start"]);
  wait(400);
  up(hand); up(palm); wait(500);
  expect(pressed).toEqual(["start"]);
});

it("is still pressed when the hand comes to rest after the finger", () => {
  const f = down("start", { n: 1 });
  wait(200);
  down("words", { n: 2 });
  wait(200);
  up(f); wait(0);
  expect(pressed).toEqual(["start"]);
});

it("never presses twice: what the browser makes a click of is left to the browser, early or late", () => {
  let f = down("start"); wait(80); up(f); click("start"); wait(500);
  expect(pressed).toEqual(["start"]);                               // the usual press
  f = down("start"); slide(f, 11); up(f); wait(30); click("start"); wait(500);
  expect(pressed).toEqual(["start", "start"]);                      // one that slid, and this browser took it all the same
  f = down("start"); wait(700); up(f); wait(500); click("start"); wait(500);
  expect(pressed).toEqual(["start", "start", "start"]);             // its click comes late
  f = down("start"); wait(700); up(f); wait(200); click("other");   // late, and by now something else is there
  expect(pressed).toEqual(["start", "start", "start", "start"]);
  click("other", 0);                                                // the keyboard is never held back
  expect(pressed.pop()).toBe("other");
  pressed.pop();
  f = down("start"); wait(80); up(f); click("start"); wait(500);
  expect(pressed.length).toBe(4);                                   // and the next press is one of its own
});

it("presses a tab along the bottom, which is a link to a part of the page", () => {
  document.querySelector("#root")!.insertAdjacentHTML("beforeend", `<nav><a id="tab" href="#rounds">Rounds</a><a id="away" href="/families">Families</a></nav>`);
  for (const a of document.querySelectorAll("nav a")) a.addEventListener("click", (e) => { pressed.push(a.id); e.preventDefault(); });
  let f = down("tab"); wait(800); up(f); wait(500);
  f = down("away"); wait(800); up(f); wait(500);
  expect(pressed).toEqual(["tab"]);
});

it("presses a switch by its words, and a lamp of the drawing, and nothing that's switched off, gone, or only rested on", () => {
  let f = down("side"); wait(800); up(f); wait(500);
  expect([pressed, (id("left") as HTMLInputElement).checked]).toEqual([["left"], true]);
  f = down("hit"); wait(800); up(f, "hit"); wait(500);
  expect(pressed).toEqual(["left", "lamp"]);
  f = down("off"); wait(800); up(f); wait(500);
  f = down("words"); wait(800); up(f); wait(500);
  f = down("start"); wait(9000); up(f); wait(500);                  // a thumb that lay there
  f = down("start"); wait(800); const start = id("start"); start.remove(); glass = []; tell("touchend", f, id("other")); wait(500);
  f = down("other"); wait(800); tell("touchcancel", f); up(f); wait(500);   // the phone took it: the bar at the top was pulled down
  expect(pressed).toEqual(["left", "lamp"]);
});
