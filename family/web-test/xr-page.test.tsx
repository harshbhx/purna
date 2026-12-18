// /xr's page around the headset session: what it offers for what the browser can open, and what it says when the
// session won't start. The session itself runs in a real (emulated) headset in e2e/xr.spec.ts.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { xrSupport } from "@/lib/xr-support";
import { Xr } from "@/pages/Xr";

function fakeXr(modes: string[], requestSession: () => Promise<never> = () => Promise.reject(new Error("no headset"))) {
  Object.defineProperty(navigator, "xr", {
    configurable: true,
    value: { isSessionSupported: (m: string) => Promise.resolve(modes.includes(m)), requestSession },
  });
}

afterEach(() => {
  delete (navigator as { xr?: unknown }).xr;
});

describe("xrSupport", () => {
  it("is nothing without WebXR, and follows isSessionSupported with it", async () => {
    expect(await xrSupport()).toEqual({ ar: false, vr: false });
    fakeXr(["immersive-vr"]);
    expect(await xrSupport()).toEqual({ ar: false, vr: true });
    Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: () => Promise.reject(new Error("blocked")) } });
    expect(await xrSupport()).toEqual({ ar: false, vr: false });
  });
});

describe("the /xr page", () => {
  it("says where to open it when this browser can't open a headset session", async () => {
    render(<Xr />);
    expect(await screen.findByText("This browser can't open a headset session")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Try the table in this browser" }).getAttribute("href")).toBe("/play");
    expect(screen.queryByRole("button", { name: "Start in the headset" })).toBeNull();
    expect(document.getElementById("xr-honest")!.textContent).toContain("hasn't been tried on a real headset yet");
  });

  it("offers your own room or a virtual one when both work, your own room first", async () => {
    fakeXr(["immersive-ar", "immersive-vr"]);
    render(<Xr />);
    const own = (await screen.findByRole("radio", { name: "Your own room" })) as HTMLInputElement;
    expect(own.checked).toBe(true);
    expect(screen.getByRole("radio", { name: "A virtual room" })).toBeTruthy();
  });

  it("goes straight to the virtual room on a headset without passthrough", async () => {
    fakeXr(["immersive-vr"]);
    render(<Xr />);
    await screen.findByRole("button", { name: "Start in the headset" });
    expect(screen.queryByRole("radio", { name: "Your own room" })).toBeNull();
  });

  it("explains a session that won't open, and stays ready to try again", async () => {
    fakeXr(["immersive-ar"]);
    render(<Xr />);
    fireEvent.click(await screen.findByRole("button", { name: "Start in the headset" }));
    await waitFor(() => expect(document.getElementById("xr-error")?.textContent).toContain("no headset"));
    expect(screen.getByRole("button", { name: "Start in the headset" })).toBeTruthy();
  });

  it("names the objects and the side in the steps, from the therapist's settings", async () => {
    fakeXr(["immersive-ar"]);
    render(<Xr />);
    await screen.findByRole("button", { name: "Start in the headset" });
    fireEvent.click(screen.getByRole("button", { name: "Settings for the therapist" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Apples" }));
    fireEvent.click(screen.getByRole("radio", { name: "Right" }));
    expect(screen.getByText("Pick every whole apple")).toBeTruthy();
    expect(screen.getByText("Leave the bitten ones. Stuck? A bell rings from your right.")).toBeTruthy();
  });
});
