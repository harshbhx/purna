// /words: hearing a line, writing it better, and sending what somebody wrote. Nothing leaves the browser by itself.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { SAYS } from "@/components/words/pick";
import { asText, readKept } from "@/lib/better-words";
import { everyWord } from "@/lib/every-word";
import { LANGS } from "@/lib/lang";
import { PLAY } from "@/lib/play-text";
import { loadText } from "@/lib/site-text";
import { voiceUrl } from "@/lib/voice";
import { EveryWord } from "@/pages/Words";

const open = async (search = "?in=gu") => { history.replaceState(null, "", `/words${search}`); const r = render(<SiteProvider><EveryWord /></SiteProvider>); await screen.findByRole("heading", { level: 2, name: "A round" }, { timeout: 5000 }); return r; };
const line = (id: string) => within(document.getElementById(`line-${id}`)!);
/** The audio element, as far as this page uses it. */
class Sound { static all: Sound[] = []; src = ""; onended: (() => void) | null = null; onerror: (() => void) | null = null; plays: string[] = []; stopped = 0; constructor() { Sound.all.push(this); } play() { this.plays.push(this.src); return Promise.resolve(); } pause() { this.stopped++; } }

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Sound.all = []; vi.stubGlobal("Audio", Sound); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear(); history.replaceState(null, "", "/"); });

describe("every word, side by side", () => {
  it("offers each language by a line of a round, in the words the round says", () => {
    for (const l of LANGS) if (l.code !== "en") expect(SAYS[l.code], l.code).toBe(PLAY[l.code].h.lamps);
  });

  it("opens in the language the address asks for, and changes to another", async () => {
    await open();
    expect(line("play-h-cups").getByText(PLAY.gu.h.cups).getAttribute("lang")).toBe("gu");
    expect(line("play-h-cups").getByText("Find the whole cups.")).toBeTruthy();
    expect(screen.getByText(/Nobody who speaks Gujarati at home has gone through them yet/)).toBeTruthy();
    await act(async () => { fireEvent.click(document.querySelector('[data-lang="hi"]')!); });
    expect(await within(await screen.findByRole("list", { name: "A round, in English and Hindi" })).findByText(PLAY.hi.h.cups)).toBeTruthy();
    expect(location.search).toBe("?in=hi");
  });

  it("says a line, and stops when it's asked again", async () => {
    await open();
    fireEvent.click(line("play-h-cups").getByRole("button", { name: "Hear this line" }));
    expect(Sound.all[0].plays).toEqual([voiceUrl("gu", PLAY.gu.h.cups)]);
    fireEvent.click(line("play-h-cups").getByRole("button", { name: "Stop" }));
    expect(line("play-h-cups").getByRole("button", { name: "Hear this line" })).toBeTruthy();
    expect(Sound.all[0].onended).toBeNull();
    // A line nobody says aloud has no button for it.
    expect(line("play-sideH").queryByRole("button", { name: "Hear this line" })).toBeNull();
  });

  it("goes through a whole part, one line after another, past one that's missing", async () => {
    await open();
    vi.useFakeTimers();
    fireEvent.click(screen.getAllByRole("button", { name: /^Hear all \d+$/ })[0]);
    const a = Sound.all[0];
    act(() => a.onended!());
    act(() => { vi.advanceTimersByTime(800); });
    act(() => a.onerror!());
    act(() => { vi.advanceTimersByTime(800); });
    expect(a.plays).toEqual([PLAY.gu.h.lamps, PLAY.gu.h.flowers, PLAY.gu.h.cups].map((w) => voiceUrl("gu", w)));
    fireEvent.click(screen.getByRole("button", { name: "Stop", description: "" }));
    act(() => { vi.advanceTimersByTime(3000); });
    expect(a.plays).toHaveLength(3);
  });

  it("keeps a better line on the device, gives it back next time, and sends all of it as plain text", async () => {
    const { unmount } = await open(), mine = "આખા કપ ગોતો.";
    fireEvent.click(line("play-h-cups").getByRole("button", { name: "Say it better" }));
    fireEvent.change(line("play-h-cups").getByLabelText(/^Your words for: Find the whole cups\./), { target: { value: `  ${mine} ` } });
    fireEvent.click(line("play-h-cups").getByRole("button", { name: "Keep this one" }));
    expect(line("play-h-cups").getByText(mine)).toBeTruthy();
    expect(line("play-h-cups").getByText(PLAY.gu.h.cups).tagName).toBe("DEL");
    fireEvent.click(screen.getAllByRole("checkbox", { name: "I’ve gone through this part" })[0]);
    unmount();

    await open();
    expect(line("play-h-cups").getByText(mine)).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("1 better line. It stays on this device until you send it.");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Copy it" })); });
    const sent = ["Purna in Gujarati: 1 better line", "Gone through: A round", "", "1. play.h.cups", "English: Find the whole cups.", `Now: ${PLAY.gu.h.cups}`, `Better: ${mine}`].join("\n");
    expect(writeText).toHaveBeenCalledWith(sent);
    const mail = new URL((screen.getByRole("link", { name: "Send by email" }) as HTMLAnchorElement).href);
    expect(mail.protocol).toBe("mailto:");
    expect(mail.searchParams.get("body")).toBe(sent);
    // Taken away again, nothing is left to send but the part that was gone through.
    fireEvent.click(line("play-h-cups").getByRole("button", { name: "Take mine away" }));
    expect(readKept("gu")).toEqual({ better: {}, done: ["play"] });
  });

  it("leaves a line alone when nothing changed, or with Escape", async () => {
    await open();
    fireEvent.click(line("play-lede").getByRole("button", { name: "Say it better" }));
    fireEvent.click(line("play-lede").getByRole("button", { name: "Keep this one" }));
    fireEvent.click(line("play-lede").getByRole("button", { name: "Say it better" }));
    fireEvent.change(line("play-lede").getByRole("textbox"), { target: { value: "x" } });
    fireEvent.keyDown(line("play-lede").getByRole("textbox"), { key: "Escape" });
    expect(line("play-lede").getByText(PLAY.gu.lede)).toBeTruthy();
    expect(localStorage.getItem("purna.words.gu")).toBeNull();
    expect(document.getElementById("words-send")).toBeNull();
  });

  it("numbers the lines it sends, in the order they stand on the page", async () => {
    const parts = everyWord("fr", (await loadText("fr")).text);
    const t = asText("fr", { better: { "xr.go": { now: "x", mine: "b" }, "play.lede": { now: "x", mine: "a" } }, done: [] }, parts);
    expect(t.split("\n")[0]).toBe("Purna in French: 2 better lines");
    expect(t.indexOf("1. play.lede")).toBeLessThan(t.indexOf("2. xr.go"));
    expect(t.indexOf("1. play.lede")).toBeGreaterThan(0);
  });
});
