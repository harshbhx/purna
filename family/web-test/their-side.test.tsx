// Which side is missed, on a device that nobody has told yet: a second phone with the invite, an app on the home screen, a browser that
// was cleared. Their page knows, and a round from the wrong side does harm.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setKey } from "@/lib/api";
import { missedOther } from "@/lib/change";
import { findings } from "@/lib/findings";
import { LANGS } from "@/lib/lang";
import { PLAY } from "@/lib/play-text";
import { keepSettings, readSettings, sideOfTheirs, USUAL } from "@/lib/play-settings";
import { toCard } from "@/lib/session";
import { Play } from "@/pages/Play";
import type { SessionJson } from "@/lib/types";
import { fakeServer, KEY, meOf, roundsUntil } from "./fake-family";
import { setReducedMotion } from "./setup";

const forRight = (n = 3): SessionJson[] => roundsUntil(1, n).map((s) => ({ ...s, settings: { ...s.settings, side: "R" } }));
const picked = () => (screen.getAllByRole("radio").find((r) => (r as HTMLInputElement).name === "missed-side" && (r as HTMLInputElement).checked) as HTMLInputElement).value;
const asked = async (rounds: SessionJson[]) => { const calls = fakeServer(() => meOf(rounds)); render(<Play />); await waitFor(() => expect(calls.some((c) => c.path === "/me")).toBe(true)); await act(async () => { await new Promise((ok) => setTimeout(ok, 30)); }); };

describe("Which side gets missed", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setReducedMotion(true); setKey(KEY); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); setReducedMotion(false); localStorage.clear(); });

  it("is the side their rounds were for, where nobody has said anything on this device", async () => {
    await asked(forRight());
    expect([picked(), readSettings().side]).toEqual(["R", "R"]);
    // It stands there to be changed, and what's chosen here from now on is what holds.
    fireEvent.click(screen.getByRole("radio", { name: "Left" }));
    cleanup();
    await asked(forRight());
    expect(picked()).toBe("L");
  });

  it("is what was said on this device, whatever their page has", async () => {
    keepSettings({ ...USUAL, side: "L" });
    await asked(forRight());
    expect(picked()).toBe("L");
  });

  it("goes by the newest round, and stays left on a page without one", () => {
    const [newest, ...before] = roundsUntil(1, 3), cards = [{ ...newest, settings: { ...newest.settings, side: "R" as const } }, ...before].map(toCard);
    expect([sideOfTheirs(cards), sideOfTheirs([]), sideOfTheirs(undefined)]).toEqual(["R", null, null]);
  });

  // Rounds for the left, with this many of six missed on each side.
  const missing = (left: number, right: number, n = 3): SessionJson[] => roundsUntil(1, n).map((s) => ({ ...s, near: { ...s.near, leftTotal: 6, leftHits: 6 - left, rightTotal: 6, rightHits: 6 - right } }));

  it("is asked again when more is missed on the other side, until somebody has chosen that one", async () => {
    keepSettings({ ...USUAL, side: "L" });
    await asked(missing(0, 2));
    const says = document.getElementById("side-other")!;
    expect(says.textContent).toBe("Lately, more was missed on the right than on the left. Is that the side that gets missed? Then choose it here. If it came on suddenly, or anything else is new, call your local emergency number now: it can be a stroke.");
    expect(screen.getByRole("group", { name: "Which side gets missed?" }).getAttribute("aria-describedby")).toBe("side-other");
    fireEvent.click(screen.getByRole("radio", { name: "Right" }));
    expect(document.getElementById("side-other")).toBeNull();
  });

  it("isn't asked again where the side is right, or a few rounds can't tell", async () => {
    keepSettings({ ...USUAL, side: "L" });
    for (const rounds of [missing(2, 0), missing(1, 1), missing(0, 2, 2)]) { await asked(rounds); expect(document.getElementById("side-other")).toBeNull(); cleanup(); }
  });

  it("is doubted by the same rule here and on the therapist's page", () => {
    let doubted = 0;
    for (let left = 0; left <= 4; left++) for (let right = 0; right <= 4; right++) for (const n of [2, 3, 5, 7]) {
      const rounds = missing(left, right, n), here = missedOther(rounds.map(toCard)), there = findings(rounds).some((f) => f.id === "opposite");
      expect([left, right, n, here]).toEqual([left, right, n, there ? "R" : null]);
      if (there) doubted++;
    }
    expect(doubted).toBeGreaterThan(10);
  });

  it("says in every language which side that is, and when to call for help", () => {
    for (const { code: l } of LANGS) {
      const { sideOther: says, left, right } = PLAY[l], has = (words: string, name: string) => words.toLowerCase().indexOf(name.toLowerCase().split(" ")[0]);
      expect(has(says("R"), right), l).toBeLessThan(has(says("R"), left));
      expect(has(says("L"), left), l).toBeLessThan(has(says("L"), right));
      expect(has(says("R"), left), l).toBeGreaterThan(-1);
    }
  });
});
