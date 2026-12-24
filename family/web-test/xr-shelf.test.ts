// The words and buttons in a headset: every line that was laid out is drawn, however many a narrow view makes of them.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { layout, sizeOf, type ShelfSpec } from "@/components/purna/xr/layout";
import { Marks } from "@/components/purna/xr/marks";
import { Sheet } from "@/components/purna/xr/sheet";
import { Shelf } from "@/components/purna/xr/shelf";
import { Slabs } from "@/components/purna/xr/slabs";
import { LANGS } from "@/lib/lang";
import { fitOf } from "@/lib/xr-view";
import { XR } from "@/lib/xr-text";

beforeEach(() => {
  // Letters a good deal wider than Gabarito's, so that every line breaks where it can.
  const g = new Proxy({ font: "", measureText(this: { font: string }, t: string) { return { width: t.length * 0.72 * Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 10) }; } } as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k: string, v) => { o[k] = v; return true; } });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(g as never);
  vi.stubGlobal("Path2D", class {});
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("the shelf", () => {
  it("draws every line there is, in the narrowest view and in every language", () => {
    const fit = fitOf({ wide: 27, tall: 38, sharp: 20, eyes: 2 }), sheet = new Sheet(), marks = new Marks(sheet, 64, 4), shelf = new Shelf(new Slabs(10, 3, true), marks, sheet, false, { fit, adds: true });
    let most = 0;
    for (const { code } of LANGS) {
      const w = XR[code], specs: ShelfSpec[] = [{ pair: [w.broken, w.whole], line: w.tryPinch }, { pair: [w.broken, w.whole], line: w.tryPull, pills: [{ id: "ok", label: w.ok, main: true }] }, { title: w.choose, line: w.startRaise, pills: [{ id: "start", label: w.go, main: true }] }, { pair: [w.broken, w.whole], line: w.below, pills: [{ id: "ok", label: w.ok, main: true }] }, { title: w.choose, line: w.below, pills: [{ id: "start", label: w.go, main: true }] }];
      for (const spec of specs) {
        shelf.show(spec);
        const { rows } = layout(spec, sheet.measure(sizeOf), fit), shown = (shelf as unknown as { leaves: { rows: { on: boolean }[] }[]; on: number }), leaf = shown.leaves[shown.on];
        expect(leaf.rows.filter((r) => r.on).length, `${code}: ${rows.map((r) => r.text).join(" / ")}`).toBe(rows.length);
        most = Math.max(most, rows.length);
      }
    }
    expect(most, "lines, more than eight of which once went missing").toBeGreaterThan(8);
  });
});
