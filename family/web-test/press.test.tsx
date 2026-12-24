// A press on the live table (components/purna/table/table-view.tsx) by a hand that shakes, or that holds the tablet as well.
// The drawing needs WebGL2, so a stand-in says which lamp is where. In real Chrome: e2e/play.spec.ts.
import { fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TableView, { type TableViewProps } from "@/components/purna/table/table-view";
import { secondFinger } from "@/lib/second-finger";
import type { Item } from "../../Assets/Scripts/Core/PurnaTypes";

const W = 360, H = 640;
/** Two lamps side by side, 80 px apart, each to be touched up to 36 px from its middle. */
const lamps = vi.hoisted(() => [{ x: 100, y: 300 }, { x: 180, y: 300 }]);
vi.mock("@/components/purna/table/scene", () => ({
  TableScene: class {
    opts = {};
    at(x: number, y: number) {
      const far = lamps.map((l) => Math.hypot(((x + 1) / 2) * 360 - l.x, ((1 - y) / 2) * 640 - l.y)), near = Math.min(...far);
      return near < 36 ? far.indexOf(near) : -1;
    }
    width() { return 40; }
    place() {} resize() {} draw() {} dispose() {}
  },
}));
const items = [{ id: 11, kind: "whole", x: -9, u: 0, sizeCm: 6 }, { id: 12, kind: "whole", x: 0, u: 0, sizeCm: 6 }] as Item[];

let ms = 0, picked: number[] = [], turned = 0;
async function table(more: Item[] = items, find?: TableViewProps["find"]) {
  const props = { find, lit: new Set<number>(), theme: "lamps" as const, side: "L" as const, large: false, neglect: "off" as const, cx: 0, cue: "none" as const, beam: 0, selected: null, dwell: 0, rocked: null, above: false, dim: 1,
    onPick: (it: Item) => picked.push(it.id), onTurn: (dx: number) => { turned += dx; }, onFail: () => {} };
  const page = render(<TableView {...props} items={more} />), cv = document.querySelector("canvas")!;
  await waitFor(() => expect(cv.width).toBe(W));                     // the scene has come
  return { ...page, other: (next: Item[]) => page.rerender(<TableView {...props} items={next} />) };
}
const finger = (what: "Down" | "Move" | "Up", x: number, y: number, id = 1) => { ms += 20; fireEvent[`pointer${what}`](document.querySelector("canvas")!, { pointerId: id, clientX: x, clientY: y, button: 0, pointerType: "touch" }); };
/** A press that slides through these places before it lifts. */
const press = (...way: [number, number][]) => { finger("Down", ...way[0]); way.slice(1).forEach((at) => finger("Move", ...at)); finger("Up", ...way[way.length - 1]); };

describe("a press on the live table", () => {
  beforeEach(() => {
    ms = 1000; picked = []; turned = 0;
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.spyOn(performance, "now").mockImplementation(() => ms);
    // jsdom lays nothing out, and has no event for a finger: a mouse's has the same place on the screen.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: W, height: H } as DOMRect);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(W);
    if (!("PointerEvent" in window)) vi.stubGlobal("PointerEvent", class extends MouseEvent { pointerId: number; pointerType: string; constructor(type: string, init: PointerEventInit = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; this.pointerType = init.pointerType ?? ""; } });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("lights the lamp it came down on, however the finger shakes while it's there, and the view keeps still", async () => {
    await table();
    press([100, 300]);
    press([100, 300], [110, 306], [122, 300]);
    press([88, 290], [101, 303], [92, 312]);
    expect(picked).toEqual([11, 11, 11]);
    expect(turned).toBe(0);
  });

  it("is a drag once it leaves that lamp, and then lights nothing, wherever it ends", async () => {
    await table();
    press([100, 300], [80, 300], [40, 300], [100, 300]);             // away, and back
    press([120, 300], [140, 300], [160, 300]);                       // over to the next one
    press([250, 500], [264, 500]);                                   // from the bare table, a hair is enough
    expect(picked).toEqual([]);
    expect(turned).not.toBe(0);
  });

  it("counts beside a thumb that only rests there, but not beside a finger that's dragging", async () => {
    await table();
    finger("Down", 20, 600, 1);
    finger("Down", 180, 300, 2);
    finger("Up", 180, 300, 2);
    finger("Move", 21, 602, 1);                                      // the thumb is still there
    finger("Down", 100, 300, 3);
    finger("Up", 100, 300, 3);
    expect(picked).toEqual([12, 11]);
    finger("Up", 21, 602, 1);
    expect(picked).toEqual([12, 11]);

    finger("Down", 300, 500, 1);
    finger("Move", 260, 500, 1);
    finger("Down", 100, 300, 2);                                     // the palm, in the middle of a drag
    finger("Up", 100, 300, 2);
    finger("Move", 240, 500, 1);
    expect(picked).toEqual([12, 11]);
    ms += 700;                                                       // and now that finger only rests there too
    finger("Down", 180, 300, 2);
    finger("Up", 180, 300, 2);
    expect(picked).toEqual([12, 11, 12]);
  });

  it("can be asked for by a page with words over the table: which lamp is at a place on the screen, if any", async () => {
    const find: { current: ((x: number, y: number) => Item | undefined) | null } = { current: null };
    const { unmount } = await table(items, find);
    expect([find.current!(100, 300)?.id, find.current!(180, 320)?.id, find.current!(250, 500)]).toEqual([11, 12, undefined]);
    unmount();
    expect(find.current).toBeNull();
  });

  it("lights nothing on a table that came after it began", async () => {
    const { other } = await table();
    finger("Down", 100, 300);
    other([{ ...items[0], id: 21 }, { ...items[1], id: 22 }]);
    finger("Up", 100, 300);
    expect(picked).toEqual([]);
  });
});

describe("a button beside a hand that rests on the glass", () => {
  it("is pressed by a second finger, which makes no click; whatever does make one is left to the click", () => {
    const act = vi.fn(), up = (pointerType: string, isPrimary: boolean) => secondFinger(act).onPointerUp({ pointerType, isPrimary } as never);
    up("touch", false);
    expect(act).toHaveBeenCalledTimes(1);
    up("touch", true); up("mouse", true); up("pen", true); up("mouse", false);
    expect(act).toHaveBeenCalledTimes(1);
  });
});
