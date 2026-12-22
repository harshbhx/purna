// /family: the code form until there's a key, the example, the dashboard, and a session's report.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearKey, setKey } from "@/lib/api";
import { toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { Family } from "@/pages/Family";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = demoJson as unknown as SessionJson[];
const sorted = demo.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));

describe("The family page", () => {
  beforeEach(() => { clearKey(); setReducedMotion(true); history.replaceState(null, "", "/family"); });
  afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });

  it("asks for the code, and shows the server's message on a bad one", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: { code: "unknown_code", message: "We couldn't find that code. Check it on the glasses." } }), { status: 404 }));
    render(<Family />);
    expect(screen.getByRole("heading", { level: 1, name: "Open your family page" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open the page" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Type the code first/);
    fireEvent.change(screen.getByLabelText("Code"), { target: { value: "DIYA-2222" } });
    fireEvent.click(screen.getByRole("button", { name: "Open the page" }));
    expect(screen.getByRole("alert").textContent).toMatch(/Type what you call them/);
    fireEvent.change(screen.getByLabelText("What do you call them?"), { target: { value: "Papa" } });
    fireEvent.click(screen.getByRole("button", { name: "Open the page" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("We couldn't find that code. Check it on the glasses."));
  });

  it("opens a labelled example with every demo session, and leaves it again", async () => {
    render(<Family />);
    fireEvent.click(screen.getByRole("button", { name: "See an example first" }));
    expect(await screen.findByRole("heading", { name: "Papa’s practice" })).toBeTruthy();
    expect(screen.getByText(/made-up rounds/)).toBeTruthy();
    expect(document.getElementById("start-round")!.getAttribute("href")).toBe("/play");
    // The latest one large, a few earlier ones as lines, and the rest a press away.
    expect(document.querySelectorAll("#latest .latest-round")).toHaveLength(1);
    expect(document.querySelectorAll("#earlier .session-card")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: `Show all ${demo.length - 1}` }));
    expect(document.querySelectorAll("#earlier .session-card")).toHaveLength(demo.length - 1);
    expect(screen.queryByRole("button", { name: /Share with doctor/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "I have a code" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Open your family page" })).toBeTruthy();
    expect(location.hash).toBe("");
  });

  it("opens the example straight from its link", async () => {
    history.replaceState(null, "", "/family#example");
    render(<Family />);
    expect(await screen.findByRole("heading", { name: "Papa’s practice" })).toBeTruthy();
  });

  it("with a key, loads the dashboard; a dead key goes back to the form with a reason", async () => {
    setKey("K".repeat(43));
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ patient: { name: "Nani" }, sessions: sorted.map(toCard), notes: [], shares: [] }), { status: 200 }));
    const { unmount } = render(<Family />);
    expect(await screen.findByRole("heading", { name: "Nani’s practice" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Share with doctor/ })).toBeTruthy();
    unmount();

    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: { code: "bad_key", message: "x" } }), { status: 401 }));
    render(<Family />);
    expect(await screen.findByText(/isn’t valid any more/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Open your family page" })).toBeTruthy();
  });

  it("opens a session with its replay, the four measures and how it felt", async () => {
    history.replaceState(null, "", "/family#example");
    render(<Family />);
    await screen.findByRole("heading", { name: "Papa’s practice" });
    fireEvent.click(screen.getAllByRole("button", { name: /^Open the round from/ })[2]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("img", { name: /Table seen from above/ })).toBeTruthy();
    expect(dialog.querySelectorAll(".measure").length).toBeGreaterThanOrEqual(5); // four, plus "Felt" (and line halving on some days)
    fireEvent.click(within(dialog).getByRole("button", { name: /Details for the therapist/ }));
    expect(within(dialog).getByText("Centre of Cancellation")).toBeTruthy();
  });
});
