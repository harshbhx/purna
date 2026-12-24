// Which side is missed, on a device that nobody has told yet: a second phone with the invite, an app on the home screen, a browser that
// was cleared. Their page knows, and a round from the wrong side does harm.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setKey } from "@/lib/api";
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
});
