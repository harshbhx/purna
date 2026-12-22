import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Doctor } from "@/pages/Doctor";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const TOKEN = "T".repeat(43);

function serve(notes: { id: string; text: string; createdAt: string }[] = []) {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith("/doctor/notes")) {
      notes.push({ id: "n" + notes.length, text: JSON.parse(String(init!.body)).text, createdAt: new Date().toISOString() });
      return new Response(JSON.stringify({ id: "n", createdAt: new Date().toISOString() }), { status: 201 });
    }
    return new Response(JSON.stringify({ patient: { name: "Papa" }, expiresAt: new Date(Date.now() + 6 * 864e5).toISOString(), sessions: demo, notes }), { status: 200 });
  });
  return calls;
}

describe("Doctor view", () => {
  beforeEach(() => { setReducedMotion(true); sessionStorage.clear(); history.replaceState(null, "", "/doctor#t=" + TOKEN); });
  afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });

  it("takes the token out of the URL, sends it as a bearer, and opens with the answer, then every session", async () => {
    const calls = serve();
    render(<Doctor />);
    expect(await screen.findByRole("heading", { name: "Papa: Purna practice" })).toBeTruthy();
    expect(location.hash).toBe("");
    expect((calls[0].init!.headers as Record<string, string>).authorization).toBe("Bearer " + TOKEN);
    expect(document.querySelectorAll("#table tbody tr")).toHaveLength(demo.length);
    expect(document.getElementById("answer")!.textContent).toBe("Finding more on the left: 44% in the first 3 sessions, 94% in the last 3.");
    expect(document.getElementById("span")!.textContent).toMatch(/^9 sessions, /);
    // The latest search is on the page; any other opens from its date, and focus comes back to it.
    expect(document.querySelector("#latest .one-session [role=img]")).toBeTruthy();
    const second = document.querySelectorAll<HTMLButtonElement>("#table .open-session")[1];
    second.focus();
    fireEvent.click(second);
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain(demo[1].summary);
    fireEvent.click(within(dialog).getByRole("button", { name: "Every number" }));
    expect(within(dialog).getByText("Centre of Cancellation")).toBeTruthy();
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(document.activeElement).toBe(second));
  });

  it("saves a note and shows it", async () => {
    serve();
    render(<Doctor />);
    await screen.findByRole("heading", { name: "Papa: Purna practice" });
    fireEvent.change(screen.getByLabelText("Add a note for the family"), { target: { value: "Try Hard on Friday." } });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/Saved/));
    expect(screen.getByText("Try Hard on Friday.")).toBeTruthy();
  });

  it("explains an expired link and a missing key in plain words", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: { code: "expired", message: "This link has expired. Ask the family for a new one." } }), { status: 410 }));
    const { unmount } = render(<Doctor />);
    expect((await screen.findByRole("alert")).textContent).toBe("This link has expired. Ask the family for a new one.");
    unmount();
    sessionStorage.clear();
    history.replaceState(null, "", "/doctor");
    render(<Doctor />);
    expect(screen.getByRole("alert").textContent).toMatch(/missing its key/);
  });
});
