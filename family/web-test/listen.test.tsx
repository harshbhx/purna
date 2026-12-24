// "Listen" on the guides and the help pages: the device reads, with a voice of its own.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listen } from "@/components/reading/listen";
import { breaths, voiceFor, wordsOf } from "@/lib/aloud";

interface Said { text: string; voice: { name: string } | null; onend?: () => void; onerror?: (e: { error: string }) => void }
const voice = (name: string, lang: string, localService = true, isDefault = false) => ({ name, lang, localService, default: isDefault });
let said: Said[] = [], cancels = 0, voices = [voice("Samantha", "en-US")], told: (() => void)[] = [];
beforeEach(() => {
  said = []; cancels = 0; told = []; voices = [voice("Samantha", "en-US")];
  vi.stubGlobal("SpeechSynthesisUtterance", class { voice = null; constructor(readonly text: string) {} });
  vi.stubGlobal("speechSynthesis", { getVoices: () => voices, speak: (u: Said) => { said.push(u); }, cancel: () => { cancels++; }, addEventListener: (_: string, f: () => void) => { told.push(f); }, removeEventListener: () => {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); document.body.innerHTML = ""; });

const PAGE = `<main id="read"><nav><p>Guides</p></nav><h1>Why he leaves half his plate</h1><p data-quiet>3 minute read</p><p>He isn't being difficult. <b>He doesn't see it.</b></p>
  <ul><li>Turn the plate.</li><li><p>Say what's there:</p><p>"Your rice is on the left."</p></li></ul>
  <table><thead><tr><th>What</th><th>How long</th></tr></thead><tbody><tr><td>A round</td><td>Three minutes</td></tr></tbody></table>
  <button class="no-print">Print</button><section data-quiet><h2>Where this comes from</h2></section></main>`;
const ends = () => act(async () => { said[said.length - 1].onend!(); });
const at = () => document.querySelector("[data-aloud]")?.textContent ?? null;
const press = (id: string) => act(async () => { fireEvent.click(document.getElementById(id)!); });

describe("the words of a page", () => {
  it("come in the order they're read: a row of a table at a time, and nothing that's only for the eye", () => {
    document.body.innerHTML = PAGE;
    expect(wordsOf(document.getElementById("read")!).map((b) => b.say)).toEqual(["Why he leaves half his plate", "He isn't being difficult. He doesn't see it.", "Turn the plate.", "Say what's there:", "\"Your rice is on the left.\"", "What. How long.", "A round. Three minutes."]);
  });
  it("go out a few sentences at a time, and only a very long one is cut", () => {
    const long = `${"word ".repeat(70).trim()}.`, parts = breaths(`One. Two. ${long} Three.`);
    expect(parts[0]).toBe("One. Two.");
    expect(parts.every((p) => p.length <= 220)).toBe(true);
    expect(parts.join(" ")).toBe(`One. Two. ${long} Three.`);
    expect([breaths("  "), breaths("No full stop")]).toEqual([[], ["No full stop"]]);
  });
});

describe("the voice", () => {
  it("is one that lives on the device: any other would be sent every word", () => {
    voices = [voice("Google US English", "en-US", false, true), voice("Lekha", "hi-IN")];
    expect(voiceFor("en")).toBeNull();
    render(<Listen of="#read" />);
    expect(document.getElementById("listen")).toBeNull();
  });
  it("may come a moment after the page, and is the best one there", async () => {
    voices = [];
    render(<Listen of="#read" />);
    expect(document.getElementById("listen")).toBeNull();
    voices = [voice("Daniel", "en_GB", true, true), voice("Samantha (Enhanced)", "en-US")];
    await act(async () => { told.forEach((f) => f()); });
    expect(screen.getByRole("button", { name: "Listen" })).toBeTruthy();
    expect(voiceFor("en")!.name).toBe("Samantha (Enhanced)");
  });
});

describe("listening", () => {
  beforeEach(async () => { const page = document.createElement("div"); page.innerHTML = PAGE; document.body.append(page); render(<Listen of="#read" />); await press("listen"); });

  it("reads on by itself to the end, with a line beside what's being read", async () => {
    expect([said[0].text, said[0].voice!.name, at()]).toEqual(["Why he leaves half his plate", "Samantha", "Why he leaves half his plate"]);
    for (let i = 0; i < 6; i++) await ends();
    expect(at()).toBe("A roundThree minutes");
    await ends();
    expect([said.length, at(), screen.getByRole("button", { name: "Listen" }).id]).toEqual([7, null, "listen"]);
  });
  it("pauses, carries on where it was, says a part again, and stops", async () => {
    await ends();
    await press("listen-pause");
    said[said.length - 1].onend!();                              // the browser ends what was cancelled, and that isn't the next line
    expect([said.length, at()]).toEqual([2, "He isn't being difficult. He doesn't see it."]);
    expect(document.getElementById("listen-pause")!.textContent).toBe("Carry on");
    await press("listen-pause");
    expect(said[2].text).toBe("He isn't being difficult. He doesn't see it.");
    await press("listen-back");
    expect([said[3].text, at()]).toEqual(["Why he leaves half his plate", "Why he leaves half his plate"]);
    document.getElementById("listen-stop")!.focus();
    await press("listen-stop");
    expect([at(), cancels > 0, document.getElementById("listen-bar"), document.activeElement]).toEqual([null, true, null, screen.getByRole("button", { name: "Listen" })]);
  });
  it("ends when the page is left", () => {
    const before = cancels;
    window.dispatchEvent(new Event("pagehide"));
    expect(cancels).toBeGreaterThan(before);
  });
});
