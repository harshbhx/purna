// The page that watches, and the card with the letters, with a line that goes nowhere in place of the room.
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShareAlong, WatchedSign } from "@/components/along/share";
import { useOwn } from "@/components/along/use-own";
import { SiteProvider } from "@/components/site/site";
import { CLOSED, type TableSays } from "@/lib/along";
import { Own } from "@/lib/along-own";
import { Along } from "@/pages/Along";

vi.mock("@/lib/can-draw", () => ({ canDraw: () => false }));

class Line {
  static all: Line[] = [];
  readyState = 1; sent: string[] = []; onmessage?: (e: { data: string }) => void; onclose?: (e: { code: number }) => void;
  constructor(readonly url: string) { Line.all.push(this); }
  send(t: string) { this.sent.push(t); }
  close() { this.readyState = 3; }
  says(...list: unknown[]) { act(() => { for (const m of list) this.onmessage?.({ data: JSON.stringify(m) }); }); }
  ends(code: number) { this.readyState = 3; act(() => this.onclose?.({ code })); }
  static get last() { return Line.all[Line.all.length - 1]; }
}
const TABLE: TableSays = { k: "table", on: "screen", theme: "lamps", side: "L", check: false, size: 60, items: [[0, -300, 40, 0], [1, -80, 10, 1], [2, 90, -60, 0], [3, 280, 0, 2]], lit: [], seen: 0, look: 0, s: 4, now: "round" };
const text = (id: string) => document.getElementById(id)?.textContent ?? null;
const at = (hash: string) => history.replaceState(null, "", `/along${hash}`);
const show = () => render(<SiteProvider><Along /></SiteProvider>);

beforeEach(() => { Line.all = []; localStorage.clear(); vi.stubGlobal("WebSocket", Line); at(""); });
afterEach(() => { vi.unstubAllGlobals(); at(""); });

describe("the page that watches", () => {
  it("asks for the letters, and goes in with the sixth, however they're typed", () => {
    show();
    const field = screen.getByLabelText("The six letters");
    fireEvent.change(field, { target: { value: "kmp rt" } });
    expect(Line.all).toHaveLength(0);
    fireEvent.change(field, { target: { value: "kmp rtw" } });
    expect(Line.last.url).toBe("wss://purna.byharsh.cv/api/v1/along/KMPRTW");
    expect(location.hash).toBe("#KMPRTW");                          // behind the #, where no server sees it
  });
  it("says that some are missing when there are too few: whoever read them out may not see the ones on one side", () => {
    show();
    const field = screen.getByLabelText("The six letters"), type = (value: string) => fireEvent.change(field, { target: { value } }), watch = () => fireEvent.click(screen.getByRole("button", { name: "Watch" }));
    type("rtw");
    expect(screen.queryByRole("alert")).toBeNull();                  // not while they're still typing
    watch();
    expect(screen.getByRole("alert").textContent).toBe("It takes all six letters. Ask them to look on both sides.");
    expect([document.activeElement, field.getAttribute("aria-describedby")]).toEqual([field, "along-wrong"]);
    type("rtwk");
    expect(screen.queryByRole("alert")).toBeNull();
    type("RTWKOI");                                                  // six, but no room has an O or an I
    watch();
    expect(screen.getByRole("alert").textContent).toContain("Nobody is sharing a round with these letters.");
    expect(Line.all).toHaveLength(0);
  });
  it("shows the round as it goes, and asks for a pause; Finish is only there in one", () => {
    at("#KMPRTW");
    show();
    expect(text("along-state")).toBe("Opening…");
    Line.last.says(TABLE);
    expect(text("along-found")).toBe("0 of 2 found");
    expect(text("along-where")).toBe("Neither end has been looked at yet.");
    Line.last.says({ k: "find", i: 0, ok: true }, { k: "seen", m: 0b1111111 }, { k: "hint", by: "bell", from: "L" });
    expect(text("along-found")).toBe("1 of 2 found");
    expect(text("along-where")).toBe("The right end hasn’t been looked at yet.");
    expect(text("along-news")).toBe("The bell rang, from the left.");
    expect(document.getElementById("along-picture")!.getAttribute("aria-label")).toBe("1 of 2 found. The right end hasn’t been looked at yet.");
    expect(document.getElementById("along-finish")).toBeNull();
    screen.getByRole("button", { name: "Pause" }).focus();
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(Line.last.sent).toEqual(['{"k":"ask","ask":"pause"}']);
    Line.last.says({ k: "now", now: "paused", s: 9 });
    expect(document.activeElement!.id).toBe("along-go");            // it stands where Pause was, so the keyboard goes on there
    expect(text("along-clock")).toBe("0:09");
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    fireEvent.click(screen.getByRole("button", { name: "Carry on" }));
    expect(Line.last.sent.slice(1)).toEqual(['{"k":"ask","ask":"finish"}', '{"k":"ask","ask":"go"}']);
    Line.last.says({ k: "now", now: "feel", s: 9 });
    expect(text("along-where")).toBe("Found 1 of 1 on the left and 0 of 1 on the right.");
    expect(document.getElementById("along-flower")).toBeNull();
    Line.last.says({ k: "now", now: "flower", s: 9 });
    expect(document.querySelector("#along-flower svg")).toBeTruthy();
    Line.last.ends(CLOSED.over);
    expect(text("along-state")).toBe("That’s the end of it. Nothing was kept.");
    fireEvent.click(screen.getByRole("button", { name: "Type other letters" }));
    expect(screen.getByLabelText("The six letters")).toHaveProperty("value", "");
    expect(location.hash).toBe("");
  });
  it("in a check it says that nobody should help", () => {
    at("#KMPRTW");
    show();
    Line.last.says({ ...TABLE, check: true });
    expect(text("along-check")).toBe("This round measures, so there’s no bell. Let them finish it on their own.");
    Line.last.says({ k: "now", now: "paused", s: 9 });
    expect(screen.getByRole("button", { name: "Carry on" })).toBeTruthy();
    expect(document.getElementById("along-finish")).toBeNull();     // the page that plays wouldn't end it for them either
  });
  it("letters that lead nowhere are typed again right there", () => {
    at("#KMPRTW");
    show();
    const l = Line.last;
    l.says({ k: "bye", why: CLOSED.unknown });                     // the line itself closes seconds later in some browsers
    expect(screen.getByRole("alert").textContent).toBe("Nobody is sharing a round with these letters. Check them, or ask for new ones.");
    expect(screen.getByLabelText("The six letters")).toHaveProperty("value", "KMPRTW");
    fireEvent.change(screen.getByLabelText("The six letters"), { target: { value: "KMPRTX" } });
    expect(Line.last.url).toMatch(/KMPRTX$/);
    l.ends(CLOSED.unknown);
    expect(screen.queryByRole("alert")).toBeNull();                // that was the first line's
    Line.last.ends(CLOSED.full);
    expect(screen.getByRole("alert").textContent).toBe("Five people are watching already.");
  });
  it("says when their line has dropped, and when its own has, and goes on by itself", async () => {
    vi.useFakeTimers();
    try {
      at("#KMPRTW");
      show();
      Line.last.says(TABLE, { k: "away" });
      expect(text("along-state")).toContain("Their connection dropped.");
      expect(document.getElementById("along-pause")).toBeNull();     // there's nobody to ask
      Line.last.says({ k: "back" });
      expect(text("along-state")).toContain("Searching");
      Line.last.ends(1006);
      expect(text("along-state")).toContain("No connection here.");
      act(() => { vi.advanceTimersByTime(800); });
      expect(Line.all).toHaveLength(2);
      Line.last.says({ ...TABLE, lit: [0] });
      expect(text("along-found")).toBe("1 of 2 found");
      // It ended while this page was off the line: that isn't a mistyped letter.
      Line.last.ends(1006);
      act(() => { vi.advanceTimersByTime(2000); });
      Line.last.ends(CLOSED.unknown);
      expect(text("along-state")).toBe("That’s the end of it. Nothing was kept.");
    } finally { vi.useRealTimers(); }
  });
});

describe("the card with the letters", () => {
  const own = (more: Partial<Own>) => ({ sharing: "off", room: "", watching: 0, open: vi.fn(async () => {}), close: vi.fn(), ...more }) as unknown as Own;
  it("shows them large, spelled out for a screen reader, with what they allow and a way to stop", async () => {
    const o = own({ sharing: "on", room: "KMPRTW", watching: 1 }), onOpen = vi.fn();
    render(<ShareAlong own={o} lang="en" open onOpen={onOpen} />);
    expect(screen.getByText("Your letters: K M P R T W").className).toBe("sr-only");
    expect(text("along-letters")).toBe("KMP RTW");
    expect(text("along-card")).toContain("open purna.byharsh.cv/along and type these letters.");
    expect(text("along-card")).toContain("They can pause the round and finish it. Nothing is kept.");
    fireEvent.click(screen.getByRole("button", { name: "Stop sharing" }));
    expect(o.close).toHaveBeenCalled();
    expect(onOpen).toHaveBeenCalledWith(false);
  });
  it("says when the letters didn't come, and tries again when it's asked to", async () => {
    const o = own({ sharing: "failed" });
    render(<ShareAlong own={o} lang="en" open onOpen={() => {}} />);
    expect(text("along-card")).toContain("The letters didn’t come. This part needs the internet.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(o.open).toHaveBeenCalled());
  });
  it("the sign is there for as long as somebody watches, and not a moment longer", () => {
    const { rerender } = render(<WatchedSign own={own({ watching: 2 })} lang="en" />);
    expect(screen.getByRole("status").textContent).toBe("2 watching");
    rerender(<WatchedSign own={own({ watching: 0 })} lang="en" />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("the page that plays", () => {
  it("stops sharing when it's left, also when the browser keeps it in its memory for Back", () => {
    const stopped = vi.spyOn(Own.prototype, "close");
    const { result, unmount } = renderHook(() => useOwn(() => {}));
    expect(stopped).not.toHaveBeenCalled();
    act(() => { window.dispatchEvent(new Event("pagehide")); });
    expect([stopped.mock.calls.length, result.current.sharing]).toEqual([1, "off"]);
    unmount();
    window.dispatchEvent(new Event("pagehide"));
    expect(stopped).toHaveBeenCalledTimes(2);
    stopped.mockRestore();
  });
});
